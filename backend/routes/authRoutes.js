const express = require('express');
const router = express.Router();

const {
  register,
  login,
  getMe,
  updatePassword,
} = require('../controllers/authController');

const { protect } = require('../middleware/auth');

// Public endpoints
router.post('/register', register);
router.post('/login', login);

// Authenticated private endpoints
router.get('/me', protect, getMe);
router.put('/update-password', protect, updatePassword);

module.exports = router;
