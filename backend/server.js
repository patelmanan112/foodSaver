require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { startExpirationService, stopExpirationService } = require('./services/expirationService');

const PORT = process.env.PORT || 5000;

/**
 * Bootstraps the backend server only AFTER database connection is confirmed
 */
const startServer = async () => {
  try {
    // 1. Establish database connection before opening HTTP port
    await connectDB();

    // 2. Start automated Food Safety Expiration background scheduler
    startExpirationService();

    // 3. Start HTTP listener
    const server = app.listen(PORT, () => {
      console.log(`===============================================`);
      console.log(`🌱 FoodSaver Backend API Server Started`);
      console.log(`📡 URL: http://localhost:${PORT}`);
      console.log(`🩺 Health: http://localhost:${PORT}/api/health`);
      console.log(`⚙️  Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`===============================================`);
    });

    // Handle unexpected process errors
    process.on('unhandledRejection', (err) => {
      console.error('UNHANDLED REJECTION! 💥 Shutting down gracefully...', err);
      stopExpirationService();
      server.close(() => {
        process.exit(1);
      });
    });
  } catch (err) {
    console.error('💥 Failed to initialize server due to database connection error:', err.message);
    process.exit(1);
  }
};

startServer();
