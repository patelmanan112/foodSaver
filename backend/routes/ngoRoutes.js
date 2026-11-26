const express = require('express');
const router = express.Router();

const {
  getMyProfile,
  updateMyProfile,
} = require('../controllers/ngoController');

const { protect, authorize } = require('../middleware/auth');

// Private NGO Profile Routes
router.get('/profile', protect, authorize('ngo'), getMyProfile);
router.put('/profile', protect, authorize('ngo'), updateMyProfile);

module.exports = router;
