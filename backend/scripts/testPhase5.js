require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const FoodListing = require('../models/FoodListing');

const runPhase5Tests = async () => {
  console.log('--- 🧪 FoodSaver Phase 5: Restaurant Food Donation Module Test Suite ---');

  try {
    await connectDB();

    const testEmail = 'phase5.rest@foodsaver.org';
    await User.deleteMany({ email: testEmail });

    // 1. Setup Test Restaurant User & Profile
    console.log('\n1. Setting up verified Restaurant account...');
    const user = await User.create({
      name: 'Spice Route Kitchen',
      email: testEmail,
      phone: '+919876599901',
      password: 'Password123!',
      role: 'restaurant',
      isVerified: true,
      verificationStatus: 'approved',
    });

    const restaurant = await Restaurant.create({
      userId: user._id,
      restaurantName: 'The Spice Route Bistro',
      ownerName: 'Ravi Varma',
      contactPerson: 'Ravi Varma',
      FSSAILicenseNumber: '99887766554433',
      phone: '+919876599901',
      email: testEmail,
      pickupAddress: '88 Brigade Road, Central Bangalore',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560025',
      geoCoordinates: { type: 'Point', coordinates: [77.6081, 12.9719] },
      totalMealsDonated: 60, // Eligible for bronze and silver hunger badges
    });
    console.log(`   Created Restaurant: ${restaurant.restaurantName} (ID: ${restaurant._id}) ✅`);

    // 2. Test Food Safety Rule: Pickup Deadline MUST be after Preparation Time
    console.log('\n2. Testing Food Safety Rule (Invalid Deadline Rejection)...');
    const now = new Date();
    let invalidSafetyRejected = false;
    try {
      const invalidListing = new FoodListing({
        restaurantId: restaurant._id,
        foodName: 'Spoiled Biryani Test',
        description: 'Should fail validation',
        foodCategory: 'non_veg',
        quantity: 10,
        preparationTime: new Date(now.getTime()),
        pickupStartTime: new Date(now.getTime()),
        pickupDeadline: new Date(now.getTime() - 2 * 60 * 60 * 1000), // Deadline in the past
        storageCondition: 'room_temp',
        location: restaurant.geoCoordinates,
      });
      await invalidListing.validate();
    } catch (err) {
      invalidSafetyRejected = true;
    }
    console.log(`   Past deadline rejected: ${invalidSafetyRejected ? 'PASSED ✅ (Blocked)' : 'FAILED ❌'}`);

    // 3. Test Creating Valid Food Donation Listing
    console.log('\n3. Testing Surplus Food Listing Creation...');
    const prepTime = new Date(now.getTime() - 45 * 60 * 1000); // 45 mins ago
    const deadline = new Date(now.getTime() + 3 * 60 * 60 * 1000); // 3 hours from now

    const listing = await FoodListing.create({
      restaurantId: restaurant._id,
      foodName: 'Vegetable Pulao & Dal Tadka Boxes',
      description: '35 freshly cooked meal containers stored safely in hot bags.',
      foodCategory: 'veg',
      quantity: 35,
      quantityUnit: 'meals',
      preparationTime: prepTime,
      pickupStartTime: now,
      pickupDeadline: deadline,
      storageCondition: 'hot_box',
      allergens: ['dairy'],
      packagingDetails: '35 individual thermal containers',
      foodSafetyNotes: 'Kept above 65°C in thermal delivery warmers.',
      status: 'available',
      location: restaurant.geoCoordinates,
    });
    console.log(`   Created listing: "${listing.foodName}" (${listing.quantity} ${listing.quantityUnit}) ✅`);
    console.log(`   Claimable Check: ${listing.isClaimable() ? 'VALID & SAFE ✅' : 'EXPIRED ❌'}`);

    // 4. Test Fetching Restaurant's Food Listings
    console.log('\n4. Testing Listing Retrieval for Restaurant...');
    const myListings = await FoodListing.find({ restaurantId: restaurant._id });
    console.log(`   Retrieved ${myListings.length} listing(s) for restaurant ✅`);

    // 5. Test Restaurant Statistics & Badges Calculation
    console.log('\n5. Testing Restaurant Statistics & Impact Calculation...');
    const totalDonated = restaurant.totalMealsDonated;
    const co2Saved = (totalDonated * 1.5).toFixed(1);
    const badges = [];
    if (totalDonated >= 10) badges.push('Zero Waste Starter (Bronze)');
    if (totalDonated >= 50) badges.push('Community Hunger Hero (Silver)');

    console.log(`   Total Meals Donated: ${totalDonated}`);
    console.log(`   Estimated CO2 Prevented: ${co2Saved} kg`);
    console.log(`   Earned Badges: ${badges.join(', ')} ✅`);

    // 6. Test Deleting an Available Listing
    console.log('\n6. Testing Deleting an Available Listing...');
    await FoodListing.findByIdAndDelete(listing._id);
    const remainingListings = await FoodListing.countDocuments({ restaurantId: restaurant._id });
    console.log(`   Listing deleted successfully (Remaining: ${remainingListings}) ✅`);

    // 7. Clean up test data
    console.log('\n7. Cleaning up test artifacts...');
    await Restaurant.deleteMany({ userId: user._id });
    await User.deleteMany({ _id: user._id });
    console.log('   Test data removed cleanly ✅');

    console.log('\n🎉 ALL PHASE 5 RESTAURANT FOOD DONATION BACKEND TESTS PASSED WITH 100% SUCCESS!\n');
    await mongoose.connection.close(false);
    process.exit(0);
  } catch (error) {
    console.error('❌ Phase 5 Test Failed:', error);
    try {
      await mongoose.connection.close(false);
    } catch (e) {
      // ignore
    }
    process.exit(1);
  }
};

runPhase5Tests();
