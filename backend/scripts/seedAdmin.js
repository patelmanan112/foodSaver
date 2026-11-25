require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

/**
 * Securely seeds the initial Admin account into MongoDB.
 * Admin accounts cannot be created via public registration APIs.
 */
const seedAdmin = async () => {
  console.log('--- 🛡️ FoodSaver Secure Admin Seeding Utility ---');

  const adminName = process.env.ADMIN_NAME;
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  // Validate presence of required environment variables
  if (!adminName || !adminEmail || !adminPassword) {
    console.error('❌ FATAL: Missing admin configuration in .env!');
    console.error('Please ensure ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD are fully configured.');
    process.exit(1);
  }

  try {
    // 1. Establish database connection
    await connectDB();

    const normalizedEmail = adminEmail.trim().toLowerCase();

    // 2. Check if an admin already exists (by email or admin role)
    const existingAdminByEmail = await User.findOne({ email: normalizedEmail });
    if (existingAdminByEmail) {
      console.log(`ℹ️ Admin account already exists with email: "${normalizedEmail}".`);
      console.log(`   User ID: ${existingAdminByEmail._id}`);
      console.log(`   Role: ${existingAdminByEmail.role}`);
      console.log(`   Verification Status: ${existingAdminByEmail.verificationStatus}`);
      console.log('No action needed. Seeding skipped to prevent duplicate records.');
      await mongoose.connection.close(false);
      process.exit(0);
    }

    const existingAdminByRole = await User.findOne({ role: 'admin' });
    if (existingAdminByRole) {
      console.log(`⚠️ An admin user already exists with email: "${existingAdminByRole.email}".`);
      console.log('Duplicate super admin creation prevented.');
      await mongoose.connection.close(false);
      process.exit(0);
    }

    // 3. Create the first Admin user
    // The User model's pre-save hook will automatically hash the password with bcrypt (12 rounds)
    const adminUser = new User({
      name: adminName.trim(),
      email: normalizedEmail,
      phone: '+919999999999', // Administrative system hotline
      password: adminPassword,
      role: 'admin',
      isActive: true,
      isVerified: true,
      verificationStatus: 'approved', // Admin is auto-verified
    });

    await adminUser.save();

    console.log('\n🎉 SUCCESS: Initial Super Admin account created securely!');
    console.log(`   ID: ${adminUser._id}`);
    console.log(`   Name: ${adminUser.name}`);
    console.log(`   Email: ${adminUser.email}`);
    console.log(`   Role: ${adminUser.role}`);
    console.log(`   Verified: ${adminUser.isVerified}`);
    console.log(`   Status: ${adminUser.verificationStatus}`);
    console.log('\n🔒 Credentials are ready for Phase 3 authentication.\n');

    await mongoose.connection.close(false);
    process.exit(0);
  } catch (error) {
    console.error('❌ FATAL ERROR during Admin seeding:', error.message);
    try {
      await mongoose.connection.close(false);
    } catch (closeErr) {
      // ignore
    }
    process.exit(1);
  }
};

seedAdmin();
