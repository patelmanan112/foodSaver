const express = require('express');
const router = express.Router();

const {
  getPlatformImpact,
  getOrganizationImpact,
} = require('../controllers/analyticsController');

const { protect } = require('../middleware/auth');

// Platform-wide public/authenticated aggregate impact metrics
router.get('/platform-impact', getPlatformImpact);

// Personalized restaurant / NGO environmental footprint reduction
router.get('/organization-impact', protect, getOrganizationImpact);

module.exports = router;
