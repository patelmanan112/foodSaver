const express = require('express');
const router = express.Router();

const {
  getMyProfile,
  updateMyProfile,
} = require('../controllers/restaurantController');

const { protect, authorize } = require('../middleware/auth');

// Private Restaurant profile routes
router.get('/profile', protect, authorize('restaurant'), getMyProfile);
router.put('/profile', protect, authorize('restaurant'), updateMyProfile);

module.exports = router;
