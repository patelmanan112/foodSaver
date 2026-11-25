const mongoose = require('mongoose');

// Configuration constants for reconnection logic
const MAX_RETRIES = parseInt(process.env.DB_MAX_RETRIES, 10) || 5;
const RETRY_DELAY_MS = parseInt(process.env.DB_RETRY_DELAY_MS, 10) || 5000;

let isConnecting = false;

/**
 * Configure and register Mongoose connection event listeners
 */
const registerConnectionListeners = () => {
  const db = mongoose.connection;

  db.on('connected', () => {
    console.log(`✅ [MongoDB] Connected to database: "${db.name}" at host: ${db.host}`);
  });

  db.on('error', (err) => {
    console.error(`❌ [MongoDB] Connection error encountered: ${err.message}`);
  });

  db.on('disconnected', () => {
    console.warn(`⚠️ [MongoDB] Disconnected from database.`);
  });

  db.on('reconnected', () => {
    console.log(`🔄 [MongoDB] Successfully reconnected to database.`);
  });
};

/**
 * Connect to MongoDB Atlas with automated retry and exponential/linear delay
 *
 * @param {number} retryCount Current retry attempt
 * @returns {Promise<mongoose.Connection>}
 */
const connectDB = async (retryCount = 1) => {
  const mongoURI = process.env.MONGO_URI;

  if (!mongoURI) {
    const errorMsg = 'FATAL: "MONGO_URI" environment variable is not defined in .env';
    console.error(`❌ [MongoDB] ${errorMsg}`);
    throw new Error(errorMsg);
  }

  // Prevent multiple simultaneous connection attempts
  if (mongoose.connection.readyState === 1) {
    console.log('ℹ️ [MongoDB] Already connected to database.');
    return mongoose.connection;
  }

  if (isConnecting) {
    console.log('ℹ️ [MongoDB] Connection attempt already in progress...');
    return;
  }

  isConnecting = true;

  try {
    console.log(`🔌 [MongoDB] Attempting database connection (Attempt ${retryCount}/${MAX_RETRIES})...`);

    await mongoose.connect(mongoURI, {
      autoIndex: true, // Build indexes automatically in development
      serverSelectionTimeoutMS: 15000, // 15s timeout for resilient replica-set handshake
      socketTimeoutMS: 45000, // Close sockets after 45s of inactivity
    });

    isConnecting = false;
    return mongoose.connection;
  } catch (err) {
    isConnecting = false;
    console.error(`❌ [MongoDB] Connection attempt ${retryCount} failed: ${err.message}`);

    if (retryCount < MAX_RETRIES) {
      console.log(`⏳ [MongoDB] Retrying in ${RETRY_DELAY_MS / 1000} seconds...`);
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      return connectDB(retryCount + 1);
    } else {
      console.error(`💥 [MongoDB] Exhausted all ${MAX_RETRIES} connection attempts. Could not connect.`);
      throw err;
    }
  }
};

/**
 * Gracefully close the MongoDB connection during process termination
 */
const handleGracefulShutdown = async (signal) => {
  console.log(`\n🛑 [MongoDB] Received ${signal}. Closing database connection gracefully...`);
  try {
    await mongoose.connection.close(false);
    console.log('✅ [MongoDB] Connection closed cleanly.');
    process.exit(0);
  } catch (err) {
    console.error(`❌ [MongoDB] Error closing connection during ${signal}:`, err);
    process.exit(1);
  }
};

// Register connection event listeners once
registerConnectionListeners();

// Listen for termination signals
process.on('SIGINT', () => handleGracefulShutdown('SIGINT'));
process.on('SIGTERM', () => handleGracefulShutdown('SIGTERM'));

module.exports = connectDB;
