const mongoose = require('mongoose');

/**
 * Connect to MongoDB using Mongoose.
 * @param {string} uri - MongoDB connection string
 */
async function connectDB(uri) {
  const conn = await mongoose.connect(uri);
  return conn;
}

/**
 * Gracefully close the active Mongoose connection.
 */
async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
