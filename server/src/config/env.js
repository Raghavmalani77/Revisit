const dotenv = require('dotenv');

// Load .env file when present (in production, platforms like Render inject env vars directly)
dotenv.config();

const NODE_ENV = process.env.NODE_ENV || 'development';

// Fail fast in production if critical secrets are missing
if (NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('FATAL: JWT_SECRET environment variable is required in production.');
}

const env = {
  NODE_ENV,
  PORT: Number(process.env.PORT) || 5000,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/revisitit',
  JWT_SECRET: process.env.JWT_SECRET || 'dev-only-secret-change-before-production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
};

module.exports = env;
