const express = require('express');
const router = express.Router();

const {
  getAdminStats,
  getRestaurants,
  verifyRestaurant,
  getNgos,
  verifyNgo,
  getUsers,
  toggleUserStatus,
  getActivityLogs,
} = require('../controllers/adminController');

const { protect, authorize } = require('../middleware/auth');

// All admin routes require authentication and admin role
router.use(protect, authorize('admin'));

// System stats
router.get('/stats', getAdminStats);

// Restaurant management
router.get('/restaurants', getRestaurants);
router.put('/restaurants/:id/verify', verifyRestaurant);

// NGO management
router.get('/ngos', getNgos);
router.put('/ngos/:id/verify', verifyNgo);

// User account moderation
router.get('/users', getUsers);
router.put('/users/:id/toggle-status', toggleUserStatus);

// Audit & Moderation Logs
router.get('/activity-logs', getActivityLogs);

module.exports = router;
