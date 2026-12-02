const Problem = require('../models/Problem');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../middleware/errorHandler');
const { parseAndValidateImport } = require('../services/importService');
const {
  getEndOfDayUTC,
  computeInitialSchedule,
  computeNextSchedule,
  computeUpdatedStreak,
} = require('../services/spacedRepetitionService');

/**
 * Escape special regex characters so user search queries like "C++" or "(DP)"
 * are treated as literal text and cannot cause ReDoS or syntax errors.
 */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const listProblems = asyncHandler(async (req, res) => {
  const { q, topic, difficulty, platform, page, limit } = req.query;

  // Always scope by userId first so MongoDB leverages our compound indexes
  const filter = { userId: req.user._id };

  if (difficulty) filter.difficulty = difficulty;
  if (platform) filter.platform = platform;
  if (topic) filter.topics = topic;

  if (q) {
    const safeRegex = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: safeRegex }, { topics: safeRegex }];
  }

  const skip = (page - 1) * limit;

  // Run data fetch and total count in parallel to cut latency in half
  const [problems, total] = await Promise.all([
    Problem.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Problem.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    problems,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

const getDueProblems = asyncHandler(async (req, res) => {
  const endOfToday = getEndOfDayUTC(new Date());

  // Uses compound index { userId: 1, nextRevisionAt: 1 }; oldest due items appear first
  const problems = await Problem.find({
    userId: req.user._id,
    nextRevisionAt: { $lte: endOfToday },
  }).sort({ nextRevisionAt: 1 });

  res.status(200).json({
    success: true,
    count: problems.length,
    problems,
  });
});

const createProblem = asyncHandler(async (req, res) => {
  const schedule = computeInitialSchedule(req.body.confidence);

  const problem = await Problem.create({
    ...req.body,
    userId: req.user._id,
    intervalIndex: schedule.intervalIndex,
    nextRevisionAt: schedule.nextRevisionAt,
  });

  res.status(201).json({
    success: true,
    problem,
  });
});

const getProblemById = asyncHandler(async (req, res) => {
  // Scope by both _id and userId to prevent IDOR (reading another user's problem)
  const problem = await Problem.findOne({ _id: req.params.id, userId: req.user._id });

  if (!problem) {
    throw new AppError(404, 'Problem not found');
  }

  res.status(200).json({
    success: true,
    problem,
  });
});

const updateProblem = asyncHandler(async (req, res) => {
  const problem = await Problem.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  );

  if (!problem) {
    throw new AppError(404, 'Problem not found');
  }

  res.status(200).json({
    success: true,
    problem,
  });
});

const deleteProblem = asyncHandler(async (req, res) => {
  const problem = await Problem.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!problem) {
    throw new AppError(404, 'Problem not found');
  }

  res.status(200).json({
    success: true,
    message: 'Problem deleted',
  });
});

const reviseProblem = asyncHandler(async (req, res) => {
  const { outcome } = req.body;
  const now = new Date();

  const problem = await Problem.findOne({ _id: req.params.id, userId: req.user._id });
  if (!problem) {
    throw new AppError(404, 'Problem not found');
  }

  const nextSchedule = computeNextSchedule({
    intervalIndex: problem.intervalIndex,
    confidence: problem.confidence,
    revisionHistory: problem.revisionHistory,
    outcome,
    now,
  });

  problem.intervalIndex = nextSchedule.intervalIndex;
  problem.nextRevisionAt = nextSchedule.nextRevisionAt;
  problem.lastRevisedAt = now;
  problem.confidence = nextSchedule.confidence;
  problem.revisionHistory.push({
    revisedAt: now,
    outcome,
    intervalDaysUsed: nextSchedule.intervalDays,
  });

  const streakUpdate = computeUpdatedStreak(req.user, now);

  // Save both problem revision and updated user streak in parallel
  const [savedProblem, updatedUser] = await Promise.all([
    problem.save(),
    User.findByIdAndUpdate(
      req.user._id,
      { $set: streakUpdate },
      { new: true }
    ),
  ]);

  res.status(200).json({
    success: true,
    problem: savedProblem,
    streak: {
      currentStreak: updatedUser.currentStreak,
      longestStreak: updatedUser.longestStreak,
    },
  });
});

const importProblems = asyncHandler(async (req, res) => {
  const validatedRows = parseAndValidateImport(req.body);
  const now = new Date();

  const docs = validatedRows.map((row) => {
    const schedule = computeInitialSchedule(row.confidence, now);
    return {
      ...row,
      userId: req.user._id,
      intervalIndex: schedule.intervalIndex,
      nextRevisionAt: schedule.nextRevisionAt,
    };
  });

  // insertMany performs a single bulk write instead of N sequential inserts
  const inserted = await Problem.insertMany(docs);

  res.status(201).json({
    success: true,
    importedCount: inserted.length,
    problems: inserted,
  });
});

module.exports = {
  listProblems,
  getDueProblems,
  createProblem,
  getProblemById,
  updateProblem,
  deleteProblem,
  reviseProblem,
  importProblems,
};
