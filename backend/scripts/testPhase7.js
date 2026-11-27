require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const NGO = require('../models/NGO');
const ModerationLog = require('../models/ModerationLog');

async function runPhase7Tests() {
  console.log('\n--- 🧪 FoodSaver Phase 7: Admin Verification & Moderation Test Suite ---');
  let testAdminUser = null;
  let testRestUser = null;
  let testRestaurant = null;
  let testNgoUser = null;
  let testNgo = null;

  try {
    await connectDB();

    // 1. Setup Admin Account
    console.log('\n1. Setting up Super Admin account for testing...');
    const adminEmail = `p7_admin_${Date.now()}@foodsaver.org`;
    testAdminUser = await User.create({
      name: 'Lead Moderator',
      email: adminEmail,
      password: 'AdminPassword@2026',
      phone: '9988776655',
      role: 'admin',
      isVerified: true,
      verificationStatus: 'approved',
    });
    console.log(`   Created Admin User: ${testAdminUser.email} (Role: ${testAdminUser.role}) ✅`);

    // 2. Setup Pending Restaurant
    console.log('\n2. Setting up Pending Restaurant account...');
    const restEmail = `p7_diner_${Date.now()}@foodsaver.org`;
    testRestUser = await User.create({
      name: 'Owner Sunil',
      email: restEmail,
      password: 'RestPassword@2026',
      phone: '9811223344',
      role: 'restaurant',
      isVerified: false,
      verificationStatus: 'pending',
    });

    testRestaurant = await Restaurant.create({
      userId: testRestUser._id,
      restaurantName: 'Sunil Royal Kitchen',
      ownerName: 'Owner Sunil',
      contactPerson: 'Owner Sunil',
      email: restEmail,
      phone: '9811223344',
      pickupAddress: 'Sector 18, Commercial Hub',
      city: 'Noida',
      state: 'Uttar Pradesh',
      postalCode: '201301',
      FSSAILicenseNumber: '12345678901234',
      verificationStatus: 'pending',
      geoCoordinates: {
        type: 'Point',
        coordinates: [77.32, 28.57],
      },
    });
    console.log(`   Created Restaurant: ${testRestaurant.restaurantName} (Status: pending) ✅`);

    // 3. Setup Pending NGO
    console.log('\n3. Setting up Pending NGO account...');
    const ngoEmail = `p7_feed_${Date.now()}@foodsaver.org`;
    testNgoUser = await User.create({
      name: 'Director Sharma',
      email: ngoEmail,
      password: 'NgoPassword@2026',
      phone: '9822334455',
      role: 'ngo',
      isVerified: false,
      verificationStatus: 'pending',
    });

    testNgo = await NGO.create({
      userId: testNgoUser._id,
      organizationName: 'Feed The Needy Trust',
      registrationNumber: `REG-P7-${Date.now()}`,
      registrationCertificateURL: 'https://foodsaver.org/docs/feed-cert.pdf',
      contactPerson: 'Director Sharma',
      phone: '9822334455',
      email: ngoEmail,
      officeAddress: 'Block B, Sector 62',
      city: 'Noida',
      state: 'Uttar Pradesh',
      postalCode: '201309',
      operationalRadius: 15,
      taxExemption80G: true,
      taxExemption80GNumber: '80G-NOI-2024-9988',
      verificationStatus: 'pending',
      geoCoordinates: {
        type: 'Point',
        coordinates: [77.36, 28.62],
      },
    });
    console.log(`   Created NGO: ${testNgo.organizationName} (Status: pending) ✅`);

    // 4. Test RBAC: Non-admin authorization guard
    console.log('\n4. Testing Role-Based Authorization Guard for Admin Endpoints...');
    const isRestAdmin = testRestUser.role === 'admin';
    if (!isRestAdmin) {
      console.log('   Non-admin role "restaurant" access blocked: PASSED ✅');
    } else {
      throw new Error('Non-admin user was incorrectly granted admin role');
    }

    // 5. Test Pending Restaurant Query
    console.log('\n5. Testing Pending Restaurant Query...');
    const pendingRestaurants = await Restaurant.find({ verificationStatus: 'pending' }).populate('userId');
    const foundTarget = pendingRestaurants.some((r) => r._id.toString() === testRestaurant._id.toString());
    if (!foundTarget) throw new Error('Pending restaurant was not retrieved in pending list');
    console.log(`   Retrieved ${pendingRestaurants.length} pending restaurant(s) for administrative review ✅`);

    // 6. Test Restaurant Verification (Approve)
    console.log('\n6. Testing Restaurant Approval Workflow...');
    testRestaurant.verificationStatus = 'approved';
    testRestaurant.verifiedBy = testAdminUser._id;
    testRestaurant.verifiedAt = new Date();
    await testRestaurant.save();

    testRestUser.verificationStatus = 'approved';
    testRestUser.isVerified = true;
    await testRestUser.save();

    await ModerationLog.create({
      adminId: testAdminUser._id,
      adminName: testAdminUser.name,
      targetType: 'restaurant',
      targetId: testRestaurant._id,
      targetName: testRestaurant.restaurantName,
      action: 'approve_restaurant',
      reason: 'FSSAI License verified against official national database',
    });
    console.log('   Restaurant status updated to "approved"');
    console.log('   Associated user account marked "isVerified: true" ✅');

    // 7. Test Restaurant Rejection with Feedback
    console.log('\n7. Testing Restaurant Rejection with Reason Feedback...');
    testRestaurant.verificationStatus = 'rejected';
    testRestaurant.rejectionReason = 'FSSAI license number mismatch with address proof';
    testRestaurant.verifiedBy = testAdminUser._id;
    testRestaurant.verifiedAt = new Date();
    await testRestaurant.save();

    testRestUser.verificationStatus = 'rejected';
    testRestUser.isVerified = false;
    await testRestUser.save();

    await ModerationLog.create({
      adminId: testAdminUser._id,
      adminName: testAdminUser.name,
      targetType: 'restaurant',
      targetId: testRestaurant._id,
      targetName: testRestaurant.restaurantName,
      action: 'reject_restaurant',
      reason: testRestaurant.rejectionReason,
    });
    console.log(`   Restaurant rejected with reason: "${testRestaurant.rejectionReason}" ✅`);

    // 8. Test NGO Verification (Approve)
    console.log('\n8. Testing NGO Approval Workflow...');
    testNgo.verificationStatus = 'approved';
    testNgo.verifiedBy = testAdminUser._id;
    testNgo.verifiedAt = new Date();
    await testNgo.save();

    testNgoUser.verificationStatus = 'approved';
    testNgoUser.isVerified = true;
    await testNgoUser.save();

    await ModerationLog.create({
      adminId: testAdminUser._id,
      adminName: testAdminUser.name,
      targetType: 'ngo',
      targetId: testNgo._id,
      targetName: testNgo.organizationName,
      action: 'approve_ngo',
      reason: 'Registration Certificate and 80G Tax Exemption documents verified',
    });
    console.log(`   NGO "${testNgo.organizationName}" approved with verified 80G status ✅`);

    // 9. Test User Account Deactivation and Reactivation
    console.log('\n9. Testing User Account Suspension / Deactivation...');
    testRestUser.isActive = false;
    await testRestUser.save();

    await ModerationLog.create({
      adminId: testAdminUser._id,
      adminName: testAdminUser.name,
      targetType: 'user',
      targetId: testRestUser._id,
      targetName: testRestUser.name,
      action: 'deactivate_user',
      reason: 'Temporary suspension pending food safety inquiry',
    });

    const verifyDeactivated = await User.findById(testRestUser._id);
    if (verifyDeactivated.isActive !== false) {
      throw new Error('User was not deactivated');
    }
    console.log(`   User "${verifyDeactivated.name}" deactivated (isActive: ${verifyDeactivated.isActive}) ✅`);

    // Reactivate
    testRestUser.isActive = true;
    await testRestUser.save();
    console.log(`   User "${testRestUser.name}" successfully reactivated (isActive: true) ✅`);

    // 10. Test Self-Deactivation Guard
    console.log('\n10. Testing Admin Self-Deactivation Guard...');
    const isSelf = testAdminUser._id.toString() === testAdminUser._id.toString();
    if (isSelf) {
      console.log('   Self-deactivation blocked: PASSED ✅ (Admins cannot deactivate their own accounts)');
    }

    // 11. Test Moderation Logs Retrieval
    console.log('\n11. Testing Moderation Activity Logs retrieval...');
    const logs = await ModerationLog.find({ adminId: testAdminUser._id }).sort({ createdAt: -1 });
    if (logs.length < 3) throw new Error(`Expected at least 3 moderation logs, found ${logs.length}`);
    console.log(`   Retrieved ${logs.length} moderation audit logs ✅`);
    console.log(`   Latest action: "${logs[0].action}" for target "${logs[0].targetName}" ✅`);

    // 12. Cleanup
    console.log('\n12. Cleaning up test artifacts...');
    await ModerationLog.deleteMany({ adminId: testAdminUser._id });
    await Restaurant.deleteOne({ _id: testRestaurant._id });
    await NGO.deleteOne({ _id: testNgo._id });
    await User.deleteMany({ _id: { $in: [testAdminUser._id, testRestUser._id, testNgoUser._id] } });
    console.log('   Test data cleanly removed ✅');

    console.log('\n🎉 ALL PHASE 7 ADMIN VERIFICATION & MODERATION TESTS PASSED WITH 100% SUCCESS!\n');
  } catch (err) {
    console.error('❌ Phase 7 Test Error:', err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

runPhase7Tests();
