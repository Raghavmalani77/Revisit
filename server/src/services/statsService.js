const Problem = require('../models/Problem');
const { getEndOfDayUTC } = require('./spacedRepetitionService');

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Return the UTC Monday (00:00:00Z) of the week containing `date`.
 */
function getWeekStartUTC(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diffToMonday);
  return d;
}

function formatWeekLabel(weekStartDate) {
  return weekStartDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Compute dashboard & public profile statistics for a user using MongoDB aggregations.
 */
async function getUserStats(user, now = new Date()) {
  const endOfToday = getEndOfDayUTC(now);

  // Build 8 continuous weekly buckets ending with the current week
  const currentWeekStart = getWeekStartUTC(now);
  const eightWeeksAgo = new Date(currentWeekStart.getTime() - 7 * 7 * ONE_DAY_MS);

  const [summaryAgg, topicAgg, weeklyRaw, difficultyAgg] = await Promise.all([
    Problem.aggregate([
      { $match: { userId: user._id } },
      {
        $group: {
          _id: null,
          totalProblems: { $sum: 1 },
          dueToday: {
            $sum: { $cond: [{ $lte: ['$nextRevisionAt', endOfToday] }, 1, 0] },
          },
          totalRevisions: { $sum: { $size: '$revisionHistory' } },
        },
      },
    ]),

    Problem.aggregate([
      { $match: { userId: user._id } },
      {
        $project: {
          topics: 1,
          confidence: 1,
          forgotCount: {
            $size: {
              $filter: {
                input: '$revisionHistory',
                as: 'rev',
                cond: { $eq: ['$$rev.outcome', 'forgot'] },
              },
            },
          },
        },
      },
      { $unwind: '$topics' },
      {
        $group: {
          _id: '$topics',
          problemCount: { $sum: 1 },
          avgConfidence: { $avg: '$confidence' },
          forgotCount: { $sum: '$forgotCount' },
        },
      },
      {
        $project: {
          _id: 0,
          topic: '$_id',
          problemCount: 1,
          avgConfidence: { $round: ['$avgConfidence', 2] },
          forgotCount: 1,
          // Higher weaknessScore = lower confidence and/or more "forgot" outcomes
          weaknessScore: {
            $round: [
              {
                $add: [
                  { $multiply: [{ $subtract: [5, '$avgConfidence'] }, 20] },
                  { $multiply: ['$forgotCount', 5] },
                ],
              },
              0,
            ],
          },
        },
      },
      { $sort: { weaknessScore: -1, problemCount: -1 } },
      { $limit: 8 },
    ]),

    Problem.find(
      { userId: user._id, createdAt: { $gte: eightWeeksAgo } },
      { createdAt: 1 }
    ).lean(),

    Problem.aggregate([
      { $match: { userId: user._id } },
      { $group: { _id: '$difficulty', count: { $sum: 1 } } },
    ]),
  ]);

  const rawSummary = summaryAgg[0] || {
    totalProblems: 0,
    dueToday: 0,
    totalRevisions: 0,
  };

  const revisionDenominator = rawSummary.totalRevisions + rawSummary.dueToday;
  const revisionCompletionRate =
    revisionDenominator === 0
      ? rawSummary.totalProblems === 0
        ? 0
        : 100
      : Math.round((rawSummary.totalRevisions / revisionDenominator) * 100);

  // Bucket recent problems into the 8 weekly slots so empty weeks still render on the chart
  const weekBuckets = new Map();
  for (let i = 7; i >= 0; i -= 1) {
    const start = new Date(currentWeekStart.getTime() - i * 7 * ONE_DAY_MS);
    weekBuckets.set(start.toISOString().slice(0, 10), {
      week: formatWeekLabel(start),
      solved: 0,
    });
  }
  weeklyRaw.forEach((doc) => {
    const key = getWeekStartUTC(new Date(doc.createdAt)).toISOString().slice(0, 10);
    if (weekBuckets.has(key)) {
      weekBuckets.get(key).solved += 1;
    }
  });

  const difficultyBreakdown = { Easy: 0, Medium: 0, Hard: 0 };
  difficultyAgg.forEach((item) => {
    if (Object.prototype.hasOwnProperty.call(difficultyBreakdown, item._id)) {
      difficultyBreakdown[item._id] = item.count;
    }
  });

  return {
    streak: {
      currentStreak: user.currentStreak || 0,
      longestStreak: user.longestStreak || 0,
    },
    summary: {
      totalProblems: rawSummary.totalProblems,
      dueToday: rawSummary.dueToday,
      totalRevisions: rawSummary.totalRevisions,
      revisionCompletionRate,
    },
    difficultyBreakdown,
    topicWeakness: topicAgg,
    weeklySolved: Array.from(weekBuckets.values()),
  };
}

module.exports = { getUserStats };
