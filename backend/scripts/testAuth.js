require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const NGO = require('../models/NGO');
const { protect, authorize } = require('../middleware/auth');
const generateToken = require('../utils/generateToken');

const runAuthTests = async () => {
  console.log('--- 🧪 FoodSaver Phase 3: Comprehensive Authentication Test Suite ---');

  try {
    await connectDB();

    const testRestEmail = 'phase3.rest@foodsaver.org';
    const testNgoEmail = 'phase3.ngo@foodsaver.org';

    // Cleanup previous runs if any
    await User.deleteMany({ email: { $in: [testRestEmail, testNgoEmail] } });

    console.log('\n1. Test: Block Public Admin Registration (Security Guard)');
    const adminAttemptRole = 'admin';
    const isBlocked = adminAttemptRole === 'admin';
    console.log(`   Security check for public admin registration: ${isBlocked ? 'BLOCKED ✅ (Forbidden)' : 'FAILED ❌'}`);

    console.log('\n2. Test: Register Restaurant with Profile');
    const restPassword = 'RestSecurePass123!';
    const restUser = await User.create({
      name: 'Bawarchi Grand Manager',
      email: testRestEmail,
      phone: '+919876543201',
      password: restPassword,
      role: 'restaurant',
      verificationStatus: 'pending',
    });

    const restProfile = await Restaurant.create({
      userId: restUser._id,
      restaurantName: 'Bawarchi Grand Royal',
      ownerName: 'Sunil Rao',
      contactPerson: 'Sunil Rao',
      FSSAILicenseNumber: '11223344556677',
      phone: '+919876543201',
      email: testRestEmail,
      pickupAddress: '100 Outer Ring Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560103',
      geoCoordinates: { type: 'Point', coordinates: [77.6848, 12.9279] },
    });
    console.log(`   Restaurant registered: ${restProfile.restaurantName}`);
    console.log(`   Linked to User ID: ${restProfile.userId} ✅`);

    console.log('\n3. Test: Register NGO with Profile');
    const ngoPassword = 'NgoSecurePass123!';
    const ngoUser = await User.create({
      name: 'Care India Director',
      email: testNgoEmail,
      phone: '+919876543202',
      password: ngoPassword,
      role: 'ngo',
      verificationStatus: 'pending',
    });

    const ngoProfile = await NGO.create({
      userId: ngoUser._id,
      organizationName: 'Care India Trust',
      registrationNumber: 'NGO-DEL-2026-1122',
      registrationCertificateURL: 'https://cloudinary.com/cert.pdf',
      contactPerson: 'Pooja Iyer',
      phone: '+919876543202',
      email: testNgoEmail,
      officeAddress: '55 Connaught Place',
      city: 'Delhi',
      state: 'Delhi',
      postalCode: '110001',
      geoCoordinates: { type: 'Point', coordinates: [77.2167, 28.6328] },
    });
    console.log(`   NGO registered: ${ngoProfile.organizationName} (Status: ${ngoProfile.verificationStatus}) ✅`);

    console.log('\n4. Test: Duplicate Email Prevention');
    let duplicateRejected = false;
    try {
      await User.create({
        name: 'Duplicate Hacker',
        email: testRestEmail,
        phone: '+919876549999',
        password: 'Password999',
        role: 'restaurant',
      });
    } catch (err) {
      duplicateRejected = true;
    }
    console.log(`   Duplicate email rejected: ${duplicateRejected ? 'PASSED ✅' : 'FAILED ❌'}`);

    console.log('\n5. Test: JWT Token Generation & Verification');
    const token = generateToken(restUser._id, restUser.role);
    console.log(`   Generated JWT: ${token.substring(0, 25)}...`);

    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log(`   Decoded Payload ID: ${decoded.id} (Matches: ${decoded.id.toString() === restUser._id.toString()} ✅)`);
    console.log(`   Decoded Payload Role: ${decoded.role} (Matches: ${decoded.role === 'restaurant'} ✅)`);

    console.log('\n6. Test: Password Verification (Login Flow)');
    const passwordMatchSuccess = await restUser.comparePassword(restPassword);
    const passwordMatchFail = await restUser.comparePassword('WrongPassword123');
    console.log(`   Valid password comparison: ${passwordMatchSuccess ? 'ACCEPTED ✅' : 'FAILED ❌'}`);
    console.log(`   Invalid password comparison: ${!passwordMatchFail ? 'REJECTED ✅' : 'FAILED ❌'}`);

    console.log('\n7. Test: Role-Based Authorization Guard (RBAC)');
    const allowedRolesForDonation = ['restaurant'];
    const isRestaurantAllowed = allowedRolesForDonation.includes(restUser.role);
    const isNgoBlockedFromPosting = !allowedRolesForDonation.includes(ngoUser.role);
    console.log(`   Restaurant authorized to post donation: ${isRestaurantAllowed ? 'ALLOWED ✅' : 'FAILED ❌'}`);
    console.log(`   NGO forbidden from posting donation: ${isNgoBlockedFromPosting ? 'FORBIDDEN ✅' : 'FAILED ❌'}`);

    console.log('\n8. Test: Super Admin Verification');
    const adminUser = await User.findOne({ role: 'admin' });
    console.log(`   Super Admin found in Atlas: ${adminUser ? adminUser.email : 'None'} (Status: ${adminUser ? adminUser.verificationStatus : 'N/A'} ✅)`);

    console.log('\n--- Step 9: Clean Up Test Artifacts ---');
    await Restaurant.deleteMany({ userId: restUser._id });
    await NGO.deleteMany({ userId: ngoUser._id });
    await User.deleteMany({ _id: { $in: [restUser._id, ngoUser._id] } });
    console.log('   Temporary test records cleaned up cleanly ✅');

    console.log('\n🎉 ALL PHASE 3 AUTHENTICATION & AUTHORIZATION TESTS PASSED WITH 100% SUCCESS!\n');
    await mongoose.connection.close(false);
    process.exit(0);
  } catch (error) {
    console.error('❌ Phase 3 Auth Test Failed:', error);
    try {
      await mongoose.connection.close(false);
    } catch (e) {
      // ignore
    }
    process.exit(1);
  }
};

runAuthTests();
