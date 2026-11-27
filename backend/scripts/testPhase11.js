/**
 * FoodSaver Phase 11 Test Suite
 * Push Notifications & Communication Pipeline Verification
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
const Notification = require('../models/Notification');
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
  console.log('     FOODSAVER PHASE 11 TEST SUITE (NOTIFICATIONS)      ');
  console.log('========================================================\n');

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected to:', mongoose.connection.name);

    server = app.listen(0);
    const port = server.address().port;
    baseUrl = `http://localhost:${port}`;
    console.log(`Test server running at ${baseUrl}\n`);

    const ts = Date.now();

    // 1. Create Restaurant User & Profile
    const restUser = await User.create({
      name: 'Chef Sanjay',
      email: `sanjay_${ts}@test.com`,
      phone: '+919876543230',
      password: 'Password123!',
      role: 'restaurant',
      isVerified: true,
      verificationStatus: 'approved',
    });

    const restaurant = await Restaurant.create({
      userId: restUser._id,
      restaurantName: 'Sanjay Palace Dining',
      ownerName: 'Chef Sanjay',
      contactPerson: 'Chef Sanjay',
      FSSAILicenseNumber: '11223344556699',
      FSSAIExpiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      phone: '+919876543230',
      email: `sanjay_${ts}@test.com`,
      pickupAddress: 'MG Road',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411001',
      geoCoordinates: { type: 'Point', coordinates: [73.8567, 18.5204] },
    });

    // 2. Create NGO User & Profile
    const ngoUser = await User.create({
      name: 'Pune Care Feed',
      email: `punecare_${ts}@test.com`,
      phone: '+919876543231',
      password: 'Password123!',
      role: 'ngo',
      isVerified: true,
      verificationStatus: 'approved',
    });

    const ngo = await NGO.create({
      userId: ngoUser._id,
      organizationName: 'Pune Care NGO',
      registrationNumber: `REG-MH-${ts}`,
      registrationCertificateURL: 'https://cdn.foodsaver.org/certs/reg-mh.pdf',
      contactPerson: 'Sunita Patil',
      phone: '+919876543231',
      email: `punecare_${ts}@test.com`,
      officeAddress: 'Shivajinagar',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411005',
      verificationStatus: 'approved',
      geoCoordinates: { type: 'Point', coordinates: [73.852, 18.531] },
    });

    const restToken = generateToken(restUser._id);
    const ngoToken = generateToken(ngoUser._id);

    // 3. Create Surplus Listing
    const now = new Date();
    const listing = await FoodListing.create({
      restaurantId: restaurant._id,
      foodName: 'Pulao & Raita Bulk Trays',
      description: '3 large hotel trays of fresh vegetable pulao',
      foodCategory: 'veg',
      quantity: 50,
      quantityUnit: 'meals',
      storageCondition: 'hot_box',
      preparationTime: new Date(now.getTime() - 30 * 60 * 1000),
      pickupStartTime: now,
      pickupDeadline: new Date(now.getTime() + 3 * 60 * 60 * 1000),
      status: 'available',
      location: restaurant.geoCoordinates,
    });

    console.log('Step 1: NGO claims surplus listing (triggers automated alert to restaurant)');
    const claimRes = await makeRequest('POST', `/api/food-listings/${listing._id}/claim`, ngoToken, {
      claimNotes: 'Van en route for collection',
    });
    console.log('Claim Status:', claimRes.status);
    if (claimRes.status !== 200) {
      throw new Error('FAIL: Claim listing returned non-200');
    }

    // Wait a brief moment for async notification insertion
    await new Promise((r) => setTimeout(r, 200));

    console.log('\nStep 2: Check Restaurant Notifications (GET /api/notifications)');
    const notifRes = await makeRequest('GET', '/api/notifications', restToken);
    console.log('Status:', notifRes.status);
    console.log('Unread Count:', notifRes.data?.unreadCount);
    const notifications = notifRes.data?.data?.notifications || [];
    console.log(`Fetched ${notifications.length} notification(s) for Restaurant`);

    const claimAlert = notifications.find((n) => n.type === 'claim_alert');
    if (claimAlert) {
      console.log(`PASS: Found claim alert! Title: "${claimAlert.title}", Body: "${claimAlert.message}"`);
    } else {
      throw new Error('FAIL: Expected claim_alert notification for restaurant');
    }

    console.log('\nStep 3: Mark specific notification as read (PATCH /api/notifications/:id/read)');
    const readRes = await makeRequest('PATCH', `/api/notifications/${claimAlert._id}/read`, restToken);
    console.log('Mark Read Status:', readRes.status);
    if (readRes.status === 200 && readRes.data?.data?.notification?.isRead === true) {
      console.log('PASS: Notification marked as read successfully');
    } else {
      throw new Error('FAIL: Could not mark notification as read');
    }

    console.log('\nStep 4: Mark all notifications as read (PATCH /api/notifications/read-all)');
    const readAllRes = await makeRequest('PATCH', '/api/notifications/read-all', restToken);
    console.log('Mark All Status:', readAllRes.status);
    if (readAllRes.status === 200) {
      console.log('PASS: Mark all as read succeeded');
    } else {
      throw new Error('FAIL: Mark all as read failed');
    }

    console.log('\n========================================================');
    console.log('   ALL PHASE 11 NOTIFICATIONS TESTS PASSED! (100%)       ');
    console.log('========================================================');

    // Cleanup
    await Notification.deleteMany({ recipientUserId: { $in: [restUser._id, ngoUser._id] } });
    await FoodListing.deleteMany({ _id: listing._id });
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
