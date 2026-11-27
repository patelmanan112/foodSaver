/**
 * FoodSaver Phase 10 Test Suite
 * Environmental Impact, ESG Metrics, and Analytics Verification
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
  console.log('========================================================');
  console.log('     FOODSAVER PHASE 10 TEST SUITE (IMPACT & ANALYTICS) ');
  console.log('========================================================\n');

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected to:', mongoose.connection.name);

    server = app.listen(0);
    const port = server.address().port;
    baseUrl = `http://localhost:${port}`;
    console.log(`Test server running at ${baseUrl}\n`);

    const ts = Date.now();

    // 1. Create Restaurant with 120 totalMealsDonated
    const restUser = await User.create({
      name: 'The Green Leaf Bistro',
      email: `greenleaf_${ts}@test.com`,
      phone: '+919876543220',
      password: 'Password123!',
      role: 'restaurant',
      isVerified: true,
      approvalStatus: 'approved',
    });

    const restaurant = await Restaurant.create({
      userId: restUser._id,
      restaurantName: 'The Green Leaf Bistro',
      ownerName: 'Chef Leela',
      contactPerson: 'Chef Leela',
      FSSAILicenseNumber: '11223344556688',
      FSSAIExpiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      phone: '+919876543220',
      email: `greenleaf_${ts}@test.com`,
      pickupAddress: 'Indiranagar 100ft Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
      totalMealsDonated: 120,
      achievementBadges: [
        { badgeName: 'First Rescue', description: 'Completed first donation.' },
        { badgeName: 'Community Champion', description: 'Donated 50+ meals.' },
      ],
      geoCoordinates: {
        type: 'Point',
        coordinates: [77.6412, 12.9716],
      },
    });

    // 2. Create NGO with 80 totalMealsDistributed
    const ngoUser = await User.create({
      name: 'Bengaluru Food Collective',
      email: `blrfood_${ts}@test.com`,
      phone: '+919876543221',
      password: 'Password123!',
      role: 'ngo',
      isVerified: true,
      approvalStatus: 'approved',
    });

    const ngo = await NGO.create({
      userId: ngoUser._id,
      organizationName: 'Bengaluru Food Collective Trust',
      registrationNumber: `REG-KA-${ts}`,
      registrationCertificateURL: 'https://cdn.foodsaver.org/certs/reg-ka.pdf',
      contactPerson: 'Arun Rao',
      phone: '+919876543221',
      email: `blrfood_${ts}@test.com`,
      officeAddress: 'Domlur Layout',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560071',
      serviceAreas: ['East Bengaluru'],
      operationalRadius: 15,
      verificationStatus: 'approved',
      geoCoordinates: {
        type: 'Point',
        coordinates: [77.6385, 12.9609],
      },
      totalMealsDistributed: 80,
    });

    const restToken = generateToken(restUser._id);
    const ngoToken = generateToken(ngoUser._id);

    console.log('Step 1: Test GET /api/analytics/platform-impact (Public / Aggregate)');
    const platformRes = await makeRequest('GET', '/api/analytics/platform-impact');
    console.log('Status:', platformRes.status);
    const impactData = platformRes.data?.data?.impact;
    console.log('Total Meals Rescued on Platform:', impactData?.totalMealsRescued);
    console.log('CO2 Diverted (kg):', impactData?.co2DivertedKg);
    console.log('Water Conserved (Liters):', impactData?.waterConservedLiters);
    console.log('Car KM Equivalent avoided:', impactData?.carKmEquivalent);

    if (platformRes.status === 200 && impactData && impactData.totalMealsRescued >= 120) {
      console.log('PASS: Platform aggregate impact retrieved accurately');
    } else {
      throw new Error('FAIL: Platform impact data mismatch');
    }

    console.log('\nStep 2: Test GET /api/analytics/organization-impact for Restaurant');
    const restImpactRes = await makeRequest('GET', '/api/analytics/organization-impact', restToken);
    console.log('Status:', restImpactRes.status);
    const restImpact = restImpactRes.data?.data;
    console.log('Restaurant Org:', restImpact?.organizationName);
    console.log('Meals Donated:', restImpact?.impact?.mealsCount);
    console.log('CO2 Saved (kg):', restImpact?.impact?.co2DivertedKg);
    console.log('Badges count:', restImpact?.badges?.length);

    if (
      restImpactRes.status === 200 &&
      restImpact?.organizationName === 'The Green Leaf Bistro' &&
      restImpact?.impact?.mealsCount === 120 &&
      restImpact?.impact?.co2DivertedKg > 0
    ) {
      console.log('PASS: Restaurant personalized impact calculations verified');
    } else {
      throw new Error('FAIL: Restaurant impact calculation mismatch');
    }

    console.log('\nStep 3: Test GET /api/analytics/organization-impact for NGO');
    const ngoImpactRes = await makeRequest('GET', '/api/analytics/organization-impact', ngoToken);
    console.log('Status:', ngoImpactRes.status);
    const ngoImpact = ngoImpactRes.data?.data;
    console.log('NGO Org:', ngoImpact?.organizationName);
    console.log('Meals Distributed:', ngoImpact?.impact?.mealsCount);
    console.log('Water Conserved (Liters):', ngoImpact?.impact?.waterConservedLiters);

    if (
      ngoImpactRes.status === 200 &&
      ngoImpact?.organizationName === 'Bengaluru Food Collective Trust' &&
      ngoImpact?.impact?.mealsCount === 80
    ) {
      console.log('PASS: NGO personalized impact calculations verified');
    } else {
      throw new Error('FAIL: NGO impact calculation mismatch');
    }

    console.log('\n========================================================');
    console.log('     ALL PHASE 10 ANALYTICS TESTS PASSED! (100%)         ');
    console.log('========================================================');

    // Cleanup
    await Restaurant.deleteMany({ _id: restaurant._id });
    await NGO.deleteMany({ _id: ngo._id });
    await User.deleteMany({ _id: { $in: [restUser._id, ngoUser._id] } });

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
