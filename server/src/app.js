const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const env = require('./config/env');
const authRoutes = require('./routes/authRoutes');
const problemRoutes = require('./routes/problemRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const publicRoutes = require('./routes/publicRoutes');
const { apiLimiter } = require('./middleware/rateLimiter');
const { AppError, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Trust first proxy (needed on Render/Vercel so express-rate-limit sees real client IPs)
app.set('trust proxy', 1);

// Security & request parsing middleware
app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true, // Allow httpOnly cookies across frontend & backend origins
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use('/api', apiLimiter);

// Health check endpoint for Render / uptime monitors
app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({ success: true, status: 'ok' });
});

// API v1 routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/problems', problemRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/public', publicRoutes);

// Catch unmatched routes
app.use((req, _res, next) => {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
});

// Centralized error response middleware
app.use(errorHandler);

module.exports = app;
