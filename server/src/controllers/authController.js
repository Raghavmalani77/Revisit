const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../middleware/errorHandler');

const COOKIE_NAME = 'token';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getCookieOptions() {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true, // Prevents client-side JS from reading the token (XSS protection)
    secure: isProd, // Send only over HTTPS in production
    sameSite: isProd ? 'none' : 'lax', // Required for cross-origin Vercel <-> Render cookies in prod
    path: '/',
  };
}

function signToken(userId) {
  return jwt.sign({ sub: userId.toString() }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

function sendAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    ...getCookieOptions(),
    maxAge: SEVEN_DAYS_MS,
  });
}

function formatUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    username: user.username,
    isPublicProfile: user.isPublicProfile,
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    lastActivityDate: user.lastActivityDate,
    createdAt: user.createdAt,
  };
}

const register = asyncHandler(async (req, res) => {
  const { name, email, username, password } = req.body;

  const user = await User.create({
    name,
    email,
    username,
    passwordHash: password, // Hashed in User pre-save hook
  });

  const token = signToken(user._id);
  sendAuthCookie(res, token);

  res.status(201).json({
    success: true,
    user: formatUser(user),
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Explicitly select passwordHash because it is hidden by default on the schema
  const user = await User.findOne({ email }).select('+passwordHash');

  // Use the same generic message for wrong email or wrong password to avoid user enumeration
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError(401, 'Invalid email or password');
  }

  const token = signToken(user._id);
  sendAuthCookie(res, token);

  res.status(200).json({
    success: true,
    user: formatUser(user),
  });
});

const logout = (_req, res) => {
  // Pass identical cookie options so browsers reliably clear cross-site cookies
  res.clearCookie(COOKIE_NAME, getCookieOptions());
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

const getMe = (req, res) => {
  res.status(200).json({
    success: true,
    user: formatUser(req.user),
  });
};

const updateMe = asyncHandler(async (req, res) => {
  const allowedUpdates = {};
  if (req.body.name !== undefined) allowedUpdates.name = req.body.name;
  if (req.body.username !== undefined) allowedUpdates.username = req.body.username;
  if (req.body.isPublicProfile !== undefined) {
    allowedUpdates.isPublicProfile = req.body.isPublicProfile;
  }

  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    { $set: allowedUpdates },
    { new: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    user: formatUser(updatedUser),
  });
});

module.exports = { register, login, logout, getMe, updateMe };
