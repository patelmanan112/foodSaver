require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');

/**
 * Diagnostic script to verify database connectivity independently
 */
const runConnectionTest = async () => {
  console.log('--- 🧪 FoodSaver Database Connection Diagnostic Test ---');
  console.log(`Checking connection string for: ${process.env.MONGO_URI ? 'Defined ✅' : 'Missing ❌'}`);

  try {
    const conn = await connectDB();
    console.log('\n🎉 SUCCESS: Connected to MongoDB successfully!');
    console.log(`Database Name: ${conn.name}`);
    console.log(`Host: ${conn.host}`);
    console.log(`Connection State: Ready (readyState = ${conn.readyState})`);

    // Cleanly close connection after test
    await mongoose.connection.close(false);
    console.log('✅ Connection closed cleanly after verification.');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ DIAGNOSTIC FAILED:', error.message);
    process.exit(1);
  }
};

runConnectionTest();
