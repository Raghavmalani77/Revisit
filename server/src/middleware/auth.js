const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('./errorHandler');

/**
 * Protect private routes by verifying the JWT stored in the httpOnly "token" cookie.
 */
const protect = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.token;

  if (!token) {
    throw new AppError(401, 'Authentication required. Please log in.');
  }

  const decoded = jwt.verify(token, env.JWT_SECRET);
  const user = await User.findById(decoded.sub);

  if (!user) {
    throw new AppError(401, 'User associated with this token no longer exists.');
  }

  req.user = user;
  next();
});

module.exports = { protect };
