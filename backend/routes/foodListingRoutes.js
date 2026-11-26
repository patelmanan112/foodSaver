const express = require('express');
const router = express.Router();

const {
  createFoodListing,
  getMyFoodListings,
  getAvailableFoodListings,
  claimFoodListing,
  getNgoClaims,
  cancelNgoClaim,
  getNgoStats,
  getFoodListingById,
  deleteFoodListing,
  getRestaurantStats,
  getPickupPass,
  verifyPickupHandshake,
  getMapPins,
  getNearbyNgos,
} = require('../controllers/foodListingController');

const { protect, authorize, requireApproved } = require('../middleware/auth');

// --- Specific/Static Routes (Must precede dynamic /:id parameter) ---

// Restaurant-Specific Endpoints
router.post('/', protect, authorize('restaurant'), createFoodListing);
router.get('/my-listings', protect, authorize('restaurant'), getMyFoodListings);
router.get('/restaurant/stats', protect, authorize('restaurant'), getRestaurantStats);

// Phase 9: Geospatial Map Pins & Nearby Partner Discovery
router.get('/map-pins', protect, getMapPins);
router.get('/nearby-ngos', protect, getNearbyNgos);

// Discovery & Public/NGO Available Food Feed
router.get('/available', protect, getAvailableFoodListings);

// NGO-Specific Endpoints
router.get('/ngo/my-claims', protect, authorize('ngo'), getNgoClaims);
router.get('/ngo/stats', protect, authorize('ngo'), getNgoStats);

// Claim Actions (Parameterized)
router.post('/:id/claim', protect, authorize('ngo'), requireApproved, claimFoodListing);
router.post('/:id/cancel-claim', protect, authorize('ngo'), cancelNgoClaim);

// Phase 8: Secure Pickup Handshake & QR Pass Endpoints
router.get('/:id/pickup-pass', protect, getPickupPass);
router.post('/:id/verify-pickup', protect, authorize('restaurant'), verifyPickupHandshake);

// General Detail & Restaurant Delete Routes
router.get('/:id', protect, getFoodListingById);
router.delete('/:id', protect, authorize('restaurant'), deleteFoodListing);

module.exports = router;
