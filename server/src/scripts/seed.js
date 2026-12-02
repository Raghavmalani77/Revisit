const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Problem = require('../models/Problem');
const { computeInitialSchedule } = require('../services/spacedRepetitionService');

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function daysAgo(n) {
  return new Date(Date.now() - n * ONE_DAY_MS);
}

async function seed() {
  await connectDB(env.MONGODB_URI);
  console.log('Connected to MongoDB for seeding...');

  const demoEmail = 'demo@revisitit.dev';
  let user = await User.findOne({ email: demoEmail });

  if (user) {
    await Problem.deleteMany({ userId: user._id });
    await User.deleteOne({ _id: user._id });
  }

  user = await User.create({
    name: 'Demo Student',
    email: demoEmail,
    username: 'demo_coder',
    passwordHash: 'DemoPass123!',
    isPublicProfile: true,
    currentStreak: 4,
    longestStreak: 7,
    lastActivityDate: new Date(),
  });

  const sampleProblems = [
    {
      title: 'Two Sum',
      link: 'https://leetcode.com/problems/two-sum/',
      platform: 'LeetCode',
      topics: ['arrays', 'hash-map'],
      difficulty: 'Easy',
      notes: 'Store `target - num` in a Map for **O(n)** time and **O(n)** space.',
      confidence: 5,
      dueOffsetDays: 5,
      revisionHistory: [{ revisedAt: daysAgo(2), outcome: 'easy', intervalDaysUsed: 7 }],
      createdAt: daysAgo(18),
    },
    {
      title: 'LRU Cache',
      link: 'https://leetcode.com/problems/lru-cache/',
      platform: 'LeetCode',
      topics: ['design', 'linked-list', 'hash-map'],
      difficulty: 'Medium',
      notes: 'Combine doubly linked list + hash map for **O(1)** `get` and `put`.',
      confidence: 2,
      dueOffsetDays: -1, // Due today!
      revisionHistory: [
        { revisedAt: daysAgo(5), outcome: 'hard', intervalDaysUsed: 3 },
        { revisedAt: daysAgo(2), outcome: 'forgot', intervalDaysUsed: 1 },
      ],
      createdAt: daysAgo(15),
    },
    {
      title: 'Coin Change',
      link: 'https://leetcode.com/problems/coin-change/',
      platform: 'LeetCode',
      topics: ['dp'],
      difficulty: 'Medium',
      notes: 'Bottom-up 1D `dp[amount]`; initialize with `Infinity`, `dp[0] = 0`.',
      confidence: 2,
      dueOffsetDays: 0, // Due today!
      revisionHistory: [{ revisedAt: daysAgo(3), outcome: 'hard', intervalDaysUsed: 3 }],
      createdAt: daysAgo(10),
    },
    {
      title: 'Word Ladder',
      link: 'https://leetcode.com/problems/word-ladder/',
      platform: 'LeetCode',
      topics: ['graphs', 'bfs'],
      difficulty: 'Hard',
      notes: 'BFS level-by-level guarantees shortest transformation sequence.',
      confidence: 1,
      dueOffsetDays: -2, // Overdue -> Due today!
      revisionHistory: [{ revisedAt: daysAgo(4), outcome: 'forgot', intervalDaysUsed: 1 }],
      createdAt: daysAgo(9),
    },
    {
      title: 'Merge Intervals',
      link: 'https://leetcode.com/problems/merge-intervals/',
      platform: 'LeetCode',
      topics: ['arrays', 'sorting'],
      difficulty: 'Medium',
      notes: 'Sort intervals by start time, then merge overlapping end bounds.',
      confidence: 4,
      dueOffsetDays: 4,
      revisionHistory: [{ revisedAt: daysAgo(3), outcome: 'easy', intervalDaysUsed: 7 }],
      createdAt: daysAgo(7),
    },
    {
      title: 'Dijkstra Shortest Path',
      link: 'https://www.geeksforgeeks.org/problems/implementing-dijkstra-set-1-adjacency-matrix/1',
      platform: 'GFG',
      topics: ['graphs', 'greedy'],
      difficulty: 'Medium',
      notes: 'Use min-heap `(dist, node)`; skip stale entries with `d > dist[u]`.',
      confidence: 3,
      dueOffsetDays: 2,
      revisionHistory: [],
      createdAt: daysAgo(3),
    },
    {
      title: 'Subarray Sum Equals K',
      link: 'https://leetcode.com/problems/subarray-sum-equals-k/',
      platform: 'LeetCode',
      topics: ['arrays', 'prefix-sum', 'hash-map'],
      difficulty: 'Medium',
      notes: 'Count occurrences of `prefixSum - k` in a map.',
      confidence: 3,
      dueOffsetDays: 0, // Due today!
      revisionHistory: [{ revisedAt: daysAgo(1), outcome: 'easy', intervalDaysUsed: 3 }],
      createdAt: daysAgo(2),
    },
    {
      title: 'Boredom',
      link: 'https://codeforces.com/problemset/problem/455/A',
      platform: 'Codeforces',
      topics: ['dp'],
      difficulty: 'Medium',
      notes: 'House Robber reduction on frequency buckets `cnt[x] * x`.',
      confidence: 2,
      dueOffsetDays: 1,
      revisionHistory: [],
      createdAt: daysAgo(1),
    },
  ];

  const docs = sampleProblems.map((item) => {
    const initial = computeInitialSchedule(item.confidence);
    return {
      userId: user._id,
      title: item.title,
      link: item.link,
      platform: item.platform,
      topics: item.topics,
      difficulty: item.difficulty,
      notes: item.notes,
      confidence: item.confidence,
      intervalIndex: initial.intervalIndex,
      nextRevisionAt: new Date(Date.now() + item.dueOffsetDays * ONE_DAY_MS),
      lastRevisedAt:
        item.revisionHistory.length > 0
          ? item.revisionHistory[item.revisionHistory.length - 1].revisedAt
          : null,
      revisionHistory: item.revisionHistory,
      createdAt: item.createdAt,
    };
  });

  await Problem.insertMany(docs);

  console.log('Seed complete!');
  console.log('Demo login -> email: demo@revisitit.dev | password: DemoPass123!');
  console.log('Public profile -> /u/demo_coder');
  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDB();
  process.exit(1);
});
