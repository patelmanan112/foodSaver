const mongoose = require('mongoose');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const NGO = require('../models/NGO');
const FoodListing = require('../models/FoodListing');
const ModerationLog = require('../models/ModerationLog');

/**
 * @desc    Get overall system stats for administrative dashboard
 * @route   GET /api/admin/stats
 * @access  Private (Admin only)
 */
const getAdminStats = async (req, res, next) => {
  try {
    const now = new Date();

    const [
      pendingRestaurantsCount,
      approvedRestaurantsCount,
      pendingNgosCount,
      approvedNgosCount,
      totalUsersCount,
      activeListingsCount,
      completedListingsCount,
      restaurants,
    ] = await Promise.all([
      Restaurant.countDocuments({ verificationStatus: 'pending' }),
      Restaurant.countDocuments({ verificationStatus: 'approved' }),
      NGO.countDocuments({ verificationStatus: 'pending' }),
      NGO.countDocuments({ verificationStatus: 'approved' }),
      User.countDocuments(),
      FoodListing.countDocuments({ status: 'available', pickupDeadline: { $gt: now } }),
      FoodListing.countDocuments({ status: 'completed' }),
      Restaurant.find().select('totalMealsDonated'),
    ]);

    const totalMealsDonated = restaurants.reduce((sum, r) => sum + (r.totalMealsDonated || 0), 0);
    const estimatedCO2PreventedKg = (totalMealsDonated * 1.5).toFixed(1);

    res.status(200).json({
      status: 'success',
      data: {
        pendingVerifications: pendingRestaurantsCount + pendingNgosCount,
        pendingRestaurantsCount,
        approvedRestaurantsCount,
        pendingNgosCount,
        approvedNgosCount,
        totalUsersCount,
        activeListingsCount,
        completedListingsCount,
        totalMealsDonated,
        estimatedCO2PreventedKg,
      },
    });
  } catch (error) {
    console.error('Admin Stats Error:', error);
    next(error);
  }
};

/**
 * @desc    Get list of restaurants for verification review
 * @route   GET /api/admin/restaurants
 * @access  Private (Admin only)
 */
const getRestaurants = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      filter.verificationStatus = status;
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { restaurantName: searchRegex },
        { FSSAILicenseNumber: searchRegex },
        { city: searchRegex },
        { phone: searchRegex },
        { email: searchRegex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [restaurants, totalCount] = await Promise.all([
      Restaurant.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate({
          path: 'userId',
          select: 'name email phone role isActive isVerified verificationStatus createdAt',
        }),
      Restaurant.countDocuments(filter),
    ]);

    res.status(200).json({
      status: 'success',
      results: restaurants.length,
      totalCount,
      currentPage: pageNum,
      totalPages: Math.ceil(totalCount / limitNum) || 1,
      data: {
        restaurants,
      },
    });
  } catch (error) {
    console.error('Get Admin Restaurants Error:', error);
    next(error);
  }
};

/**
 * @desc    Approve or reject a restaurant's FSSAI license / kitchen credentials
 * @route   PUT /api/admin/restaurants/:id/verify
 * @access  Private (Admin only)
 */
const verifyRestaurant = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { action, rejectionReason } = req.body;

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid action. Must be "approve" or "reject".',
      });
    }

    if (action === 'reject' && (!rejectionReason || !rejectionReason.trim())) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide a descriptive reason for rejecting this restaurant verification.',
      });
    }

    const restaurant = await Restaurant.findById(id);
    if (!restaurant) {
      return res.status(404).json({
        status: 'fail',
        message: 'Restaurant profile not found.',
      });
    }

    const isApproved = action === 'approve';
    const newStatus = isApproved ? 'approved' : 'rejected';
    const reasonText = isApproved ? '' : rejectionReason.trim();

    // 1. Update Restaurant record
    restaurant.verificationStatus = newStatus;
    restaurant.rejectionReason = reasonText;
    restaurant.verifiedBy = req.user._id;
    restaurant.verifiedAt = new Date();
    await restaurant.save();

    // 2. Sync corresponding User record
    const user = await User.findById(restaurant.userId);
    if (user) {
      user.verificationStatus = newStatus;
      user.isVerified = isApproved;
      await user.save();
    }

    // 3. Create Moderation Audit Log
    await ModerationLog.create({
      adminId: req.user._id,
      adminName: req.user.name,
      targetType: 'restaurant',
      targetId: restaurant._id,
      targetName: restaurant.restaurantName,
      action: isApproved ? 'approve_restaurant' : 'reject_restaurant',
      reason: reasonText,
      metadata: {
        FSSAILicenseNumber: restaurant.FSSAILicenseNumber,
        city: restaurant.city,
      },
    });

    res.status(200).json({
      status: 'success',
      message: `Restaurant "${restaurant.restaurantName}" has been successfully ${newStatus}.`,
      data: {
        restaurant,
      },
    });
  } catch (error) {
    console.error('Verify Restaurant Error:', error);
    next(error);
  }
};

/**
 * @desc    Get list of NGOs for verification review
 * @route   GET /api/admin/ngos
 * @access  Private (Admin only)
 */
const getNgos = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      filter.verificationStatus = status;
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { organizationName: searchRegex },
        { registrationNumber: searchRegex },
        { city: searchRegex },
        { phone: searchRegex },
        { email: searchRegex },
        { contactPerson: searchRegex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [ngos, totalCount] = await Promise.all([
      NGO.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate({
          path: 'userId',
          select: 'name email phone role isActive isVerified verificationStatus createdAt',
        }),
      NGO.countDocuments(filter),
    ]);

    res.status(200).json({
      status: 'success',
      results: ngos.length,
      totalCount,
      currentPage: pageNum,
      totalPages: Math.ceil(totalCount / limitNum) || 1,
      data: {
        ngos,
      },
    });
  } catch (error) {
    console.error('Get Admin NGOs Error:', error);
    next(error);
  }
};

/**
 * @desc    Approve or reject an NGO's registration certificate
 * @route   PUT /api/admin/ngos/:id/verify
 * @access  Private (Admin only)
 */
const verifyNgo = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { action, rejectionReason } = req.body;

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid action. Must be "approve" or "reject".',
      });
    }

    if (action === 'reject' && (!rejectionReason || !rejectionReason.trim())) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide a descriptive reason for rejecting this NGO verification.',
      });
    }

    const ngo = await NGO.findById(id);
    if (!ngo) {
      return res.status(404).json({
        status: 'fail',
        message: 'NGO profile not found.',
      });
    }

    const isApproved = action === 'approve';
    const newStatus = isApproved ? 'approved' : 'rejected';
    const reasonText = isApproved ? '' : rejectionReason.trim();

    // 1. Update NGO record
    ngo.verificationStatus = newStatus;
    ngo.rejectionReason = reasonText;
    ngo.verifiedBy = req.user._id;
    ngo.verifiedAt = new Date();
    await ngo.save();

    // 2. Sync corresponding User record
    const user = await User.findById(ngo.userId);
    if (user) {
      user.verificationStatus = newStatus;
      user.isVerified = isApproved;
      await user.save();
    }

    // 3. Create Moderation Audit Log
    await ModerationLog.create({
      adminId: req.user._id,
      adminName: req.user.name,
      targetType: 'ngo',
      targetId: ngo._id,
      targetName: ngo.organizationName,
      action: isApproved ? 'approve_ngo' : 'reject_ngo',
      reason: reasonText,
      metadata: {
        registrationNumber: ngo.registrationNumber,
        city: ngo.city,
        taxExemption80G: ngo.taxExemption80G,
      },
    });

    res.status(200).json({
      status: 'success',
      message: `NGO "${ngo.organizationName}" has been successfully ${newStatus}.`,
      data: {
        ngo,
      },
    });
  } catch (error) {
    console.error('Verify NGO Error:', error);
    next(error);
  }
};

/**
 * @desc    Get all registered users across roles
 * @route   GET /api/admin/users
 * @access  Private (Admin only)
 */
const getUsers = async (req, res, next) => {
  try {
    const { role, status, search, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (role && role !== 'all') {
      filter.role = role;
    }

    if (status === 'active') {
      filter.isActive = true;
    } else if (status === 'inactive') {
      filter.isActive = false;
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { name: searchRegex },
        { email: searchRegex },
        { phone: searchRegex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [users, totalCount] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      User.countDocuments(filter),
    ]);

    res.status(200).json({
      status: 'success',
      results: users.length,
      totalCount,
      currentPage: pageNum,
      totalPages: Math.ceil(totalCount / limitNum) || 1,
      data: {
        users,
      },
    });
  } catch (error) {
    console.error('Get Admin Users Error:', error);
    next(error);
  }
};

/**
 * @desc    Activate or deactivate user account
 * @route   PUT /api/admin/users/:id/toggle-status
 * @access  Private (Admin only)
 */
const toggleUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive, reason } = req.body;

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        status: 'fail',
        message: 'Field "isActive" (boolean) is required.',
      });
    }

    // Guard: Prevent self-deactivation by admin
    if (req.user._id.toString() === id.toString()) {
      return res.status(400).json({
        status: 'fail',
        message: 'Security Alert: You cannot deactivate your own administrative account.',
      });
    }

    const targetUser = await User.findById(id);
    if (!targetUser) {
      return res.status(404).json({
        status: 'fail',
        message: 'Target user account not found.',
      });
    }

    targetUser.isActive = isActive;
    await targetUser.save();

    const actionName = isActive ? 'activate_user' : 'deactivate_user';
    const reasonText = (reason || '').trim() || (isActive ? 'Administrative reactivation' : 'Administrative suspension');

    await ModerationLog.create({
      adminId: req.user._id,
      adminName: req.user.name,
      targetType: 'user',
      targetId: targetUser._id,
      targetName: targetUser.name,
      action: actionName,
      reason: reasonText,
      metadata: {
        email: targetUser.email,
        role: targetUser.role,
      },
    });

    res.status(200).json({
      status: 'success',
      message: `User account "${targetUser.name}" (${targetUser.email}) has been ${isActive ? 'activated' : 'deactivated'}.`,
      data: {
        user: targetUser,
      },
    });
  } catch (error) {
    console.error('Toggle User Status Error:', error);
    next(error);
  }
};

/**
 * @desc    Get moderation activity logs
 * @route   GET /api/admin/activity-logs
 * @access  Private (Admin only)
 */
const getActivityLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [logs, totalCount] = await Promise.all([
      ModerationLog.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate({
          path: 'adminId',
          select: 'name email role',
        }),
      ModerationLog.countDocuments(),
    ]);

    res.status(200).json({
      status: 'success',
      results: logs.length,
      totalCount,
      currentPage: pageNum,
      totalPages: Math.ceil(totalCount / limitNum) || 1,
      data: {
        logs,
      },
    });
  } catch (error) {
    console.error('Get Activity Logs Error:', error);
    next(error);
  }
};

module.exports = {
  getAdminStats,
  getRestaurants,
  verifyRestaurant,
  getNgos,
  verifyNgo,
  getUsers,
  toggleUserStatus,
  getActivityLogs,
};
