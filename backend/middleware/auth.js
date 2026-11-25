const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const NGO = require('../models/NGO');

/**
 * Middleware: Protect routes and verify JWT bearer token
 */
const protect = async (req, res, next) => {
  let token;

  // 1. Check for token in Authorization header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      status: 'fail',
      message: 'Access denied. Authentication token not provided. Please log in.',
    });
  }

  try {
    // 2. Verify token signature and expiration
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Check if user still exists in database
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return res.status(401).json({
        status: 'fail',
        message: 'The user belonging to this token no longer exists.',
      });
    }

    // 4. Check if user account has been deactivated
    if (!currentUser.isActive) {
      return res.status(403).json({
        status: 'fail',
        message: 'Your account has been deactivated. Please contact support.',
      });
    }

    // 5. Attach user document to request
    req.user = currentUser;

    // 6. Optionally attach populated role profile for fast access
    if (currentUser.role === 'restaurant') {
      req.restaurant = await Restaurant.findOne({ userId: currentUser._id });
    } else if (currentUser.role === 'ngo') {
      req.ngo = await NGO.findOne({ userId: currentUser._id });
    }

    next();
  } catch (error) {
    console.error('JWT Verification Error:', error.message);
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        status: 'fail',
        message: 'Session expired. Please log in again.',
      });
    }
    return res.status(401).json({
      status: 'fail',
      message: 'Invalid authentication token.',
    });
  }
};

/**
 * Middleware: Role-Based Access Control (RBAC)
 * Restricts route access to specified roles
 *
 * @param  {...string} roles Allowed roles ('restaurant', 'ngo', 'admin')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'fail',
        message: `Forbidden: User role "${req.user ? req.user.role : 'unauthenticated'}" is not authorized to access this resource.`,
      });
    }
    next();
  };
};

/**
 * Middleware: Verification Guard
 * Ensures user account has been formally reviewed and approved by an Admin
 */
const requireApproved = (req, res, next) => {
  if (req.user.role === 'admin') {
    return next(); // Admins bypass verification checks
  }

  if (req.user.verificationStatus !== 'approved') {
    return res.status(403).json({
      status: 'fail',
      message: `Account verification pending. Current status: "${req.user.verificationStatus}". An administrator must approve your registration before you can perform this action.`,
    });
  }
  next();
};

module.exports = {
  protect,
  authorize,
  requireApproved,
};
