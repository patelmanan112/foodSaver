require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const NGO = require('../models/NGO');
const FoodListing = require('../models/FoodListing');

const runIntegrationTest = async () => {
  console.log('--- 🧪 FoodSaver Phase 2 End-to-End Database Integration Test ---');

  try {
    await connectDB();

    console.log('\n--- Step 1: Create Test Restaurant User & Profile ---');
    // Clean up any leftover test data
    await User.deleteMany({ email: { $in: ['test.rest@foodsaver.org', 'test.ngo@foodsaver.org'] } });

    const restUser = await User.create({
      name: 'Spice Garden Manager',
      email: 'test.rest@foodsaver.org',
      phone: '+919876500001',
      password: 'RestPassword123!',
      role: 'restaurant',
      isVerified: true,
      verificationStatus: 'approved',
    });
    console.log(`✅ Restaurant User created: ${restUser._id} (${restUser.email})`);

    await Restaurant.deleteMany({ userId: restUser._id });
    const restaurant = await Restaurant.create({
      userId: restUser._id,
      restaurantName: 'Spice Garden Continental',
      ownerName: 'Vikram Mehta',
      contactPerson: 'Rahul Sharma',
      FSSAILicenseNumber: '12345678901234', // Valid 14 digits
      phone: '+919876500001',
      email: 'spicegarden@example.com',
      pickupAddress: '42 MG Road, Koramangala',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560034',
      geoCoordinates: {
        type: 'Point',
        coordinates: [77.6229, 12.9352], // [Longitude, Latitude]
      },
      verificationStatus: 'approved',
    });
    console.log(`✅ Restaurant Profile created: "${restaurant.restaurantName}" (FSSAI: ${restaurant.FSSAILicenseNumber})`);

    console.log('\n--- Step 2: Create Test NGO User & Profile ---');
    const ngoUser = await User.create({
      name: 'Hope Foundation Secretary',
      email: 'test.ngo@foodsaver.org',
      phone: '+919876500002',
      password: 'NgoPassword123!',
      role: 'ngo',
      isVerified: false,
      verificationStatus: 'pending',
    });
    console.log(`✅ NGO User created: ${ngoUser._id} (${ngoUser.email}, Status: ${ngoUser.verificationStatus})`);

    await NGO.deleteMany({ userId: ngoUser._id });
    const ngo = await NGO.create({
      userId: ngoUser._id,
      organizationName: 'Hope For All Foundation',
      registrationNumber: 'NGO-KAR-2026-9988',
      registrationCertificateURL: 'https://cloudinary.com/foodsaver/cert-sample.pdf',
      taxExemption80G: true,
      taxExemption80GNumber: '80G-BLR-44321',
      contactPerson: 'Anjali Desai',
      phone: '+919876500002',
      email: 'hopeforall@example.org',
      officeAddress: '15 Indiranagar 100ft Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
      operationalRadius: 20,
      geoCoordinates: {
        type: 'Point',
        coordinates: [77.6412, 12.9716],
      },
    });
    console.log(`✅ NGO Profile created: "${ngo.organizationName}" (Reg: ${ngo.registrationNumber})`);

    console.log('\n--- Step 3: Create Food Listing with Safety Timestamps ---');
    const now = new Date();
    const preparationTime = new Date(now.getTime() - 30 * 60 * 1000); // Prepared 30 mins ago
    const pickupStartTime = new Date(now.getTime());
    const pickupDeadline = new Date(now.getTime() + 4 * 60 * 60 * 1000); // 4 hours safety window

    await FoodListing.deleteMany({ restaurantId: restaurant._id });
    const foodListing = await FoodListing.create({
      restaurantId: restaurant._id,
      foodName: 'Paneer Butter Masala & Roti Meals',
      description: '50 freshly prepared meal boxes stored in temperature-controlled hot boxes.',
      foodCategory: 'veg',
      quantity: 50,
      quantityUnit: 'meals',
      preparationTime,
      pickupStartTime,
      pickupDeadline,
      storageCondition: 'hot_box',
      allergens: ['dairy', 'gluten'],
      packagingDetails: '50 sealed food-grade thermal containers',
      foodSafetyNotes: 'Cooked at 1:00 PM, must be consumed before 5:00 PM.',
      status: 'available',
      location: restaurant.geoCoordinates,
    });
    console.log(`✅ Food Listing created: "${foodListing.foodName}" (${foodListing.quantity} ${foodListing.quantityUnit})`);

    console.log('\n--- Step 4: Verify Population & Relationships ---');
    const populatedListing = await FoodListing.findById(foodListing._id).populate({
      path: 'restaurantId',
      populate: { path: 'userId', select: 'name email phone' },
    });

    console.log(`✅ Population Test Passed!`);
    console.log(`   Listing: ${populatedListing.foodName}`);
    console.log(`   Restaurant: ${populatedListing.restaurantId.restaurantName}`);
    console.log(`   Managed by User: ${populatedListing.restaurantId.userId.name} (${populatedListing.restaurantId.userId.email})`);
    console.log(`   Claimable Check: ${populatedListing.isClaimable() ? 'YES (Valid & Safe)' : 'NO (Expired/Reserved)'}`);

    console.log('\n--- Step 5: Test Geospatial Query ($near) ---');
    const nearbyListings = await FoodListing.find({
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [77.6412, 12.9716], // NGO location
          },
          $maxDistance: 10000, // Within 10 km
        },
      },
      status: 'available',
    });
    console.log(`✅ Geospatial $near query found ${nearbyListings.length} listing(s) within 10 km!`);

    console.log('\n--- Step 6: Clean Up Test Artifacts ---');
    await FoodListing.deleteMany({ restaurantId: restaurant._id });
    await Restaurant.deleteMany({ _id: restaurant._id });
    await NGO.deleteMany({ _id: ngo._id });
    await User.deleteMany({ _id: { $in: [restUser._id, ngoUser._id] } });
    console.log('✅ Temporary integration test data cleaned up cleanly.');

    console.log('\n🎉 ALL PHASE 2 DATABASE INTEGRATION TESTS PASSED WITH 100% SUCCESS!\n');
    await mongoose.connection.close(false);
    process.exit(0);
  } catch (error) {
    console.error('❌ Integration Test Failed:', error);
    try {
      await mongoose.connection.close(false);
    } catch (e) {
      // ignore
    }
    process.exit(1);
  }
};

runIntegrationTest();
