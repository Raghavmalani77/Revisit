const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../middleware/errorHandler');
const { getUserStats } = require('../services/statsService');

const getDashboardStats = asyncHandler(async (req, res) => {
  const stats = await getUserStats(req.user);
  res.status(200).json({
    success: true,
    stats,
  });
});

const getPublicProfile = asyncHandler(async (req, res) => {
  const username = req.params.username.trim().toLowerCase();
  const user = await User.findOne({ username });

  // Return 404 for both missing and private profiles so private usernames aren't leaked
  if (!user || !user.isPublicProfile) {
    throw new AppError(404, 'Public profile not found');
  }

  const stats = await getUserStats(user);

  // Strictly return public display name, username, and aggregate stats only
  res.status(200).json({
    success: true,
    profile: {
      name: user.name,
      username: user.username,
      memberSince: user.createdAt,
      stats,
    },
  });
});

module.exports = { getDashboardStats, getPublicProfile };
