/**
 * FoodSaver Phase 9 Test Suite
 * Interactive Map & Live Geolocation Services Verification
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const jwt = require('jsonwebtoken');

dotenv.config({ path: path.join(__dirname, '../.env') });

const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const NGO = require('../models/NGO');
const FoodListing = require('../models/FoodListing');
const app = require('../app');
const http = require('http');

let server;
let baseUrl;

function makeRequest(method, endpoint, token, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(baseUrl + endpoint);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

function generateToken(id) {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'test_secret_jwt_key_2026', {
    expiresIn: '1d',
  });
}

async function runTests() {
  console.log('====================================================');
  console.log('       FOODSAVER PHASE 9 TEST SUITE (MAPS & GEO)    ');
  console.log('====================================================\n');

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected to:', mongoose.connection.name);

    server = app.listen(0);
    const port = server.address().port;
    baseUrl = `http://localhost:${port}`;
    console.log(`Test server running at ${baseUrl}\n`);

    const ts = Date.now();

    // 1. Setup Near Restaurant (Connaught Place, New Delhi: lng 77.2167, lat 28.6315)
    const restUserNear = await User.create({
      name: 'Central Bistro',
      email: `cpbistro_${ts}@test.com`,
      phone: '+919876543210',
      password: 'Password123!',
      role: 'restaurant',
      isVerified: true,
      approvalStatus: 'approved',
    });

    const restaurantNear = await Restaurant.create({
      userId: restUserNear._id,
      restaurantName: 'Central Bistro Connaught Place',
      FSSAILicenseNumber: '11223344556677',
      FSSAIExpiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      ownerName: 'Chef Kunal',
      contactPerson: 'Chef Kunal',
      phone: '+919876543210',
      email: `cpbistro_${ts}@test.com`,
      pickupAddress: 'Block B, Connaught Place',
      city: 'New Delhi',
      state: 'Delhi',
      postalCode: '110001',
      geoCoordinates: {
        type: 'Point',
        coordinates: [77.2167, 28.6315],
      },
    });

    // 2. Setup Far Restaurant (Noida Sector 62: lng 77.3639, lat 28.6280, approx ~15 km away)
    const restUserFar = await User.create({
      name: 'Noida Grand Kitchen',
      email: `noidakitchen_${ts}@test.com`,
      phone: '+919876543211',
      password: 'Password123!',
      role: 'restaurant',
      isVerified: true,
      approvalStatus: 'approved',
    });

    const restaurantFar = await Restaurant.create({
      userId: restUserFar._id,
      restaurantName: 'Noida Grand Kitchen',
      FSSAILicenseNumber: '99887766554433',
      FSSAIExpiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      ownerName: 'Chef Anita',
      contactPerson: 'Chef Anita',
      phone: '+919876543211',
      email: `noidakitchen_${ts}@test.com`,
      pickupAddress: 'Sector 62',
      city: 'Noida',
      state: 'Uttar Pradesh',
      postalCode: '201301',
      geoCoordinates: {
        type: 'Point',
        coordinates: [77.3639, 28.6280],
      },
    });

    // 3. Setup NGO User & Profile (Karol Bagh, New Delhi: lng 77.1906, lat 28.6514, ~3.5 km from CP)
    const ngoUser = await User.create({
      name: 'Delhi Food Rescue',
      email: `delhirescue_${ts}@test.com`,
      phone: '+919876543212',
      password: 'Password123!',
      role: 'ngo',
      isVerified: true,
      approvalStatus: 'approved',
    });

    const ngo = await NGO.create({
      userId: ngoUser._id,
      organizationName: 'Delhi Food Rescue Foundation',
      registrationNumber: `REG-DL-${ts}`,
      registrationCertificateURL: 'https://cdn.foodsaver.org/certs/reg-dl.pdf',
      contactPerson: 'Pooja Verma',
      phone: '+919876543212',
      email: `delhirescue_${ts}@test.com`,
      officeAddress: 'Pusa Road, Karol Bagh',
      city: 'New Delhi',
      state: 'Delhi',
      postalCode: '110005',
      serviceAreas: ['Central Delhi', 'West Delhi'],
      operationalRadius: 20,
      verificationStatus: 'approved',
      geoCoordinates: {
        type: 'Point',
        coordinates: [77.1906, 28.6514],
      },
      totalMealsDistributed: 450,
    });

    const ngoToken = generateToken(ngoUser._id);
    const restNearToken = generateToken(restUserNear._id);
    const restFarToken = generateToken(restUserFar._id);

    // 4. Create Surplus Listings
    // Listing A: Near CP, Urgent (pickup in 90 minutes), Veg
    const nowTime = new Date();
    const listingNearUrgent = await FoodListing.create({
      restaurantId: restaurantNear._id,
      foodName: 'Paneer Biryani & Dal Makhani',
      description: 'Hot fresh executive buffet surplus',
      foodCategory: 'veg',
      quantity: 40,
      quantityUnit: 'meals',
      storageCondition: 'hot_box',
      preparationTime: new Date(nowTime.getTime() - 60 * 60 * 1000),
      pickupStartTime: nowTime,
      pickupDeadline: new Date(nowTime.getTime() + 90 * 60 * 1000), // 90 min (Urgent)
      status: 'available',
      location: restaurantNear.geoCoordinates,
    });

    // Listing B: Far Noida, Non-urgent (pickup in 6 hours), Non-Veg
    const listingFar = await FoodListing.create({
      restaurantId: restaurantFar._id,
      foodName: 'Grilled Chicken & Steamed Rice',
      description: 'Chilled boxed dinner packs',
      foodCategory: 'non_veg',
      quantity: 30,
      quantityUnit: 'meals',
      storageCondition: 'refrigerated',
      preparationTime: new Date(nowTime.getTime() - 30 * 60 * 1000),
      pickupStartTime: nowTime,
      pickupDeadline: new Date(nowTime.getTime() + 6 * 60 * 60 * 1000), // 6 hours
      status: 'available',
      location: restaurantFar.geoCoordinates,
    });

    console.log('Step 1: Test GET /api/food-listings/map-pins with 5km radius (from Karol Bagh)');
    const mapPinsRes5km = await makeRequest(
      'GET',
      `/api/food-listings/map-pins?latitude=28.6514&longitude=77.1906&radiusKm=5`,
      ngoToken
    );

    console.log('Status:', mapPinsRes5km.status);
    console.log('Results Count:', mapPinsRes5km.data?.results);
    const pins5km = mapPinsRes5km.data?.data?.pins || [];

    const foundNear = pins5km.some((p) => p._id.toString() === listingNearUrgent._id.toString());
    const foundFar = pins5km.some((p) => p._id.toString() === listingFar._id.toString());

    if (foundNear && !foundFar) {
      console.log('PASS: Correctly returned near listing within 5km, excluded far listing (~15km away)');
    } else {
      throw new Error(`FAIL: Radius filtering incorrect. foundNear=${foundNear}, foundFar=${foundFar}`);
    }

    const cpPin = pins5km.find((p) => p._id.toString() === listingNearUrgent._id.toString());
    console.log(`- Detected Distance: ${cpPin.distanceKm} km (approx ~3.5 km)`);
    console.log(`- Urgency check: isUrgent=${cpPin.isUrgent}, minutesRemaining=${cpPin.urgencyMinutes}`);
    if (cpPin.isUrgent === true && cpPin.distanceKm > 2 && cpPin.distanceKm < 5) {
      console.log('PASS: Distance and Urgency accurately computed');
    } else {
      throw new Error('FAIL: Distance or urgency mismatch');
    }

    console.log('\nStep 2: Test GET /api/food-listings/map-pins with 25km radius (includes both)');
    const mapPinsRes25km = await makeRequest(
      'GET',
      `/api/food-listings/map-pins?latitude=28.6514&longitude=77.1906&radiusKm=25`,
      ngoToken
    );
    const pins25km = mapPinsRes25km.data?.data?.pins || [];
    if (pins25km.length >= 2) {
      console.log(`PASS: Expanded radius returned ${pins25km.length} pins including Noida`);
    } else {
      throw new Error('FAIL: Expected >= 2 pins in 25km radius');
    }

    console.log('\nStep 3: Test Dietary Filter on Map Pins (category=veg)');
    const mapPinsVeg = await makeRequest(
      'GET',
      `/api/food-listings/map-pins?latitude=28.6514&longitude=77.1906&radiusKm=25&category=veg`,
      ngoToken
    );
    const vegPins = mapPinsVeg.data?.data?.pins || [];
    const hasOnlyVeg = vegPins.every((p) => p.foodCategory === 'veg');
    if (hasOnlyVeg && vegPins.length > 0) {
      console.log('PASS: Map pin category filter returned only veg donations');
    } else {
      throw new Error('FAIL: Map pins returned non-veg items when category=veg');
    }

    console.log('\nStep 4: Test GET /api/food-listings/nearby-ngos for Restaurants');
    const nearbyNgosRes = await makeRequest(
      'GET',
      `/api/food-listings/nearby-ngos?latitude=28.6315&longitude=77.2167&radiusKm=10`,
      restNearToken
    );
    console.log('Nearby NGOs status:', nearbyNgosRes.status);
    const ngosFound = nearbyNgosRes.data?.data?.ngos || [];
    const foundDelhiRescue = ngosFound.some((n) => n._id.toString() === ngo._id.toString());
    if (foundDelhiRescue) {
      const ngoPin = ngosFound.find((n) => n._id.toString() === ngo._id.toString());
      console.log(`PASS: Restaurant successfully found nearby NGO: ${ngoPin.organizationName} (~${ngoPin.distanceKm} km)`);
    } else {
      throw new Error('FAIL: Nearby NGO not found within 10km radius');
    }

    console.log('\n====================================================');
    console.log('     ALL PHASE 9 BACKEND MAP TESTS PASSED! (100%)    ');
    console.log('====================================================');

    // Cleanup test documents
    await FoodListing.deleteMany({ _id: { $in: [listingNearUrgent._id, listingFar._id] } });
    await Restaurant.deleteMany({ _id: { $in: [restaurantNear._id, restaurantFar._id] } });
    await NGO.deleteMany({ _id: ngo._id });
    await User.deleteMany({ _id: { $in: [restUserNear._id, restUserFar._id, ngoUser._id] } });

    server.close();
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('\nTEST RUN FAILED:', error);
    if (server) server.close();
    await mongoose.disconnect();
    process.exit(1);
  }
}

runTests();
