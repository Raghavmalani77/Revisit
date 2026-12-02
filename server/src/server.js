const app = require('./app');
const env = require('./config/env');
const { connectDB } = require('./config/db');

async function startServer() {
  try {
    await connectDB(env.MONGODB_URI);
    console.log('Connected to MongoDB');

    app.listen(env.PORT, () => {
      console.log(`RevisitIt server running on port ${env.PORT} (${env.NODE_ENV})`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
