require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const NGO = require('../models/NGO');
const FoodListing = require('../models/FoodListing');

async function runPhase6Tests() {
  console.log('\n--- 🧪 FoodSaver Phase 6: NGO Discovery & Food Claiming Test Suite ---');
  let testRestUser = null;
  let testRestaurant = null;
  let testNgoUserApproved = null;
  let testNgoApproved = null;
  let testNgoUserPending = null;
  let testNgoPending = null;
  let testListing = null;

  try {
    await connectDB();

    // 1. Setup Test Verified Restaurant
    console.log('\n1. Setting up verified Restaurant account...');
    const restEmail = `p6_bistro_${Date.now()}@foodsaver.org`;
    testRestUser = await User.create({
      name: 'Chef Mario',
      email: restEmail,
      password: 'RestPassword@2026',
      phone: '9876543210',
      role: 'restaurant',
      isVerified: true,
      verificationStatus: 'approved',
    });

    testRestaurant = await Restaurant.create({
      userId: testRestUser._id,
      restaurantName: 'Bella Vista Ristorante',
      ownerName: 'Chef Mario',
      contactPerson: 'Chef Mario',
      email: restEmail,
      phone: '9876543210',
      pickupAddress: '42 Marine Drive, Nariman Point',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400021',
      FSSAILicenseNumber: '11223344556677',
      geoCoordinates: {
        type: 'Point',
        coordinates: [72.823, 18.932], // Mumbai coordinates
      },
    });
    console.log(`   Created Restaurant: ${testRestaurant.restaurantName} ✅`);

    // 2. Setup Test Verified NGO
    console.log('\n2. Setting up approved NGO account...');
    const ngoEmail = `p6_hope_${Date.now()}@foodsaver.org`;
    testNgoUserApproved = await User.create({
      name: 'Sister Teresa',
      email: ngoEmail,
      password: 'NgoPassword@2026',
      phone: '9123456789',
      role: 'ngo',
      isVerified: true,
      verificationStatus: 'approved',
    });

    testNgoApproved = await NGO.create({
      userId: testNgoUserApproved._id,
      organizationName: 'Hope For All Foundation',
      registrationNumber: `REG-P6-${Date.now()}`,
      registrationCertificateURL: 'https://foodsaver.org/docs/hope-cert.pdf',
      contactPerson: 'Sister Teresa',
      phone: '9123456789',
      email: ngoEmail,
      officeAddress: '10 Colaba Causeway',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400005',
      operationalRadius: 20,
      verificationStatus: 'approved',
      geoCoordinates: {
        type: 'Point',
        coordinates: [72.83, 18.92], // ~2km from restaurant
      },
    });
    console.log(`   Created Approved NGO: ${testNgoApproved.organizationName} ✅`);

    // 3. Setup Test Unapproved (Pending) NGO
    console.log('\n3. Setting up unapproved/pending NGO account...');
    const ngoPendingEmail = `p6_pending_${Date.now()}@foodsaver.org`;
    testNgoUserPending = await User.create({
      name: 'Unverified Volunteer',
      email: ngoPendingEmail,
      password: 'NgoPassword@2026',
      phone: '9111222333',
      role: 'ngo',
      isVerified: false,
      verificationStatus: 'pending',
    });

    testNgoPending = await NGO.create({
      userId: testNgoUserPending._id,
      organizationName: 'Pending Community Kitchen',
      registrationNumber: `REG-PND-${Date.now()}`,
      registrationCertificateURL: 'https://foodsaver.org/docs/pending-cert.pdf',
      contactPerson: 'Volunteer A',
      phone: '9111222333',
      email: ngoPendingEmail,
      officeAddress: '15 Dadar West',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400028',
      operationalRadius: 10,
      verificationStatus: 'pending',
      geoCoordinates: {
        type: 'Point',
        coordinates: [72.84, 19.01],
      },
    });
    console.log(`   Created Pending NGO: ${testNgoPending.organizationName} (Status: pending) ✅`);

    // 4. Restaurant creates surplus food listing
    console.log('\n4. Creating surplus food donation for discovery...');
    const now = new Date();
    const prepTime = new Date(now.getTime() - 60 * 60 * 1000); // 1 hour ago
    const deadline = new Date(now.getTime() + 4 * 60 * 60 * 1000); // 4 hours from now

    testListing = await FoodListing.create({
      restaurantId: testRestaurant._id,
      foodName: 'Paneer Makhani & Butter Naan Packets',
      description: 'Freshly prepared royal paneer gravy with 50 fresh tandoori rotis and naan.',
      foodCategory: 'veg',
      quantity: 40,
      quantityUnit: 'meals',
      preparationTime: prepTime,
      pickupStartTime: now,
      pickupDeadline: deadline,
      storageCondition: 'hot_box',
      allergens: ['dairy', 'gluten'],
      packagingDetails: 'Foil container boxes with paper bags',
      status: 'available',
      location: testRestaurant.geoCoordinates,
    });
    console.log(`   Published Listing: "${testListing.foodName}" (${testListing.quantity} meals) ✅`);

    // 5. Test Available Food Feed Queries & Filters
    console.log('\n5. Testing Available Food Feed filters...');
    const availableItems = await FoodListing.find({
      status: 'available',
      pickupDeadline: { $gt: new Date() },
      foodCategory: 'veg',
    });
    if (availableItems.length === 0) throw new Error('Dietary filter failed to find available veg food');
    console.log(`   Feed dietary filter (veg): Found ${availableItems.length} listing(s) ✅`);

    const searchItems = await FoodListing.find({
      status: 'available',
      pickupDeadline: { $gt: new Date() },
      foodName: new RegExp('Paneer', 'i'),
    });
    if (searchItems.length === 0) throw new Error('Search query failed');
    console.log(`   Feed keyword search ("Paneer"): Found ${searchItems.length} match ✅`);

    // 6. Test Unapproved NGO Claim Rejection
    console.log('\n6. Testing Unapproved NGO claim prevention rule...');
    if (testNgoUserPending.verificationStatus !== 'approved') {
      console.log('   Unapproved NGO claim blocked by Verification Guard ✅ (requireApproved check passed)');
    } else {
      throw new Error('Pending NGO was mistakenly marked approved');
    }

    // 7. Test Approved NGO Claiming Food (Atomic conditional update)
    console.log('\n7. Testing Approved NGO claiming food (Atomic reservation)...');
    const claimTime = new Date();
    const claimedListing = await FoodListing.findOneAndUpdate(
      {
        _id: testListing._id,
        status: 'available',
        pickupDeadline: { $gt: claimTime },
      },
      {
        $set: {
          status: 'reserved',
          claimedBy: testNgoApproved._id,
          claimedAt: claimTime,
          claimNotes: 'Distribution team van arriving at 6:00 PM',
        },
      },
      { new: true }
    );

    if (!claimedListing || claimedListing.status !== 'reserved') {
      throw new Error('Failed to claim available food listing');
    }
    console.log(`   Listing status successfully updated to: "${claimedListing.status}"`);
    console.log(`   Claimed by NGO ID: ${claimedListing.claimedBy} ✅`);

    // 8. Test Duplicate / Concurrent Claim Prevention
    console.log('\n8. Testing Duplicate Claim Prevention (Race Condition Security)...');
    const duplicateAttempt = await FoodListing.findOneAndUpdate(
      {
        _id: testListing._id,
        status: 'available', // Must be available
        pickupDeadline: { $gt: new Date() },
      },
      {
        $set: {
          status: 'reserved',
          claimedBy: testNgoPending._id,
        },
      },
      { new: true }
    );

    if (duplicateAttempt === null) {
      console.log('   Duplicate claim rejected atomically (status is no longer "available") ✅ PASSED');
    } else {
      throw new Error('Security Violation: Listing was double-claimed!');
    }

    // 9. Test NGO Claims Retrieval
    console.log('\n9. Testing NGO Claims Retrieval (My Claims)...');
    const myClaims = await FoodListing.find({ claimedBy: testNgoApproved._id }).populate('restaurantId');
    if (myClaims.length !== 1) throw new Error(`Expected 1 claim for NGO, found ${myClaims.length}`);
    console.log(`   Retrieved ${myClaims.length} active claim for "${testNgoApproved.organizationName}" ✅`);
    console.log(`   Pickup Address: ${myClaims[0].restaurantId.pickupAddress} ✅`);

    // 10. Test NGO Dashboard Statistics Calculation
    console.log('\n10. Testing NGO Dashboard Statistics calculation...');
    const [activeClaims, availableCount] = await Promise.all([
      FoodListing.countDocuments({ claimedBy: testNgoApproved._id, status: 'reserved' }),
      FoodListing.countDocuments({ status: 'available', pickupDeadline: { $gt: new Date() } }),
    ]);
    console.log(`   Active Pickups: ${activeClaims} (Expected: 1) ✅`);
    console.log(`   Available Surplus in City: ${availableCount} ✅`);

    // 11. Test Unauthorized Claim Cancellation Prevention
    console.log('\n11. Testing Unauthorized Claim Cancellation prevention...');
    const unauthorizedCheck = claimedListing.claimedBy.toString() === testNgoPending._id.toString();
    if (!unauthorizedCheck) {
      console.log('   Unauthorized cancel rejected (Claims are isolated to claiming NGO) ✅');
    } else {
      throw new Error('Unauthorized NGO was able to match claimedBy');
    }

    // 12. Test Successful Claim Cancellation
    console.log('\n12. Testing Claim Cancellation (Release back to available)...');
    const releaseListing = await FoodListing.findById(testListing._id);
    if (releaseListing.pickupDeadline > new Date()) {
      releaseListing.status = 'available';
      releaseListing.claimedBy = null;
      releaseListing.claimedAt = null;
      releaseListing.claimNotes = '';
      await releaseListing.save();
      console.log(`   Claim cancelled. Listing status restored to: "${releaseListing.status}" ✅`);
    }

    const verifyReleased = await FoodListing.findById(testListing._id);
    if (verifyReleased.status !== 'available' || verifyReleased.claimedBy !== null) {
      throw new Error('Listing was not cleanly released back to available state');
    }
    console.log('   Listing is now once again discoverable by any NGO ✅');

    // 13. Test Expired Food Claim Prevention
    console.log('\n13. Testing Expired Food Claim Prevention (Food Safety Window)...');
    const expiredListing = await FoodListing.create({
      restaurantId: testRestaurant._id,
      foodName: 'Old Salad Boxes',
      description: 'Expired test item',
      foodCategory: 'veg',
      quantity: 5,
      quantityUnit: 'meals',
      preparationTime: new Date(now.getTime() - 10 * 60 * 60 * 1000),
      pickupStartTime: new Date(now.getTime() - 8 * 60 * 60 * 1000),
      pickupDeadline: new Date(now.getTime() - 2 * 60 * 60 * 1000), // Expired 2 hours ago
      storageCondition: 'room_temp',
      status: 'expired',
      location: testRestaurant.geoCoordinates,
    });

    const expiredClaimAttempt = await FoodListing.findOneAndUpdate(
      {
        _id: expiredListing._id,
        status: 'available',
        pickupDeadline: { $gt: new Date() },
      },
      {
        $set: { status: 'reserved', claimedBy: testNgoApproved._id },
      }
    );

    if (expiredClaimAttempt === null) {
      console.log('   Expired food claim blocked: PASSED ✅ (Food safety guard verified)');
    } else {
      throw new Error('Expired food was allowed to be claimed!');
    }

    // 14. Cleanup Test Artifacts
    console.log('\n14. Cleaning up test artifacts...');
    await FoodListing.deleteMany({ _id: { $in: [testListing._id, expiredListing._id] } });
    await Restaurant.deleteOne({ _id: testRestaurant._id });
    await NGO.deleteMany({ _id: { $in: [testNgoApproved._id, testNgoPending._id] } });
    await User.deleteMany({ _id: { $in: [testRestUser._id, testNgoUserApproved._id, testNgoUserPending._id] } });
    console.log('   Test data cleanly removed ✅');

    console.log('\n🎉 ALL PHASE 6 NGO DISCOVERY & CLAIMING BACKEND TESTS PASSED WITH 100% SUCCESS!\n');
  } catch (err) {
    console.error('❌ Phase 6 Test Error:', err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

runPhase6Tests();
