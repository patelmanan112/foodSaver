const Restaurant = require('../models/Restaurant');
const User = require('../models/User');

/**
 * @desc    Get profile for currently authenticated restaurant
 * @route   GET /api/restaurants/profile
 * @access  Private (Restaurant only)
 */
const getMyProfile = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ userId: req.user._id }).populate({
      path: 'userId',
      select: 'name email phone role isVerified verificationStatus profileImage',
    });

    if (!restaurant) {
      return res.status(404).json({
        status: 'fail',
        message: 'Restaurant profile not found.',
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        restaurant,
      },
    });
  } catch (error) {
    console.error('Get Restaurant Profile Error:', error);
    next(error);
  }
};

/**
 * @desc    Update restaurant profile settings
 * @route   PUT /api/restaurants/profile
 * @access  Private (Restaurant only)
 */
const updateMyProfile = async (req, res, next) => {
  try {
    const {
      restaurantName,
      ownerName,
      contactPerson,
      phone,
      pickupAddress,
      city,
      state,
      postalCode,
      operationalHours,
      restaurantImage,
    } = req.body;

    const restaurant = await Restaurant.findOne({ userId: req.user._id });
    if (!restaurant) {
      return res.status(404).json({
        status: 'fail',
        message: 'Restaurant profile not found.',
      });
    }

    // Apply allowed updates
    if (restaurantName) restaurant.restaurantName = restaurantName.trim();
    if (ownerName) restaurant.ownerName = ownerName.trim();
    if (contactPerson) restaurant.contactPerson = contactPerson.trim();
    if (phone) restaurant.phone = phone.trim();
    if (pickupAddress) restaurant.pickupAddress = pickupAddress.trim();
    if (city) restaurant.city = city.trim();
    if (state) restaurant.state = state.trim();
    if (postalCode) restaurant.postalCode = postalCode.trim();
    if (operationalHours) {
      if (typeof operationalHours === 'string' && operationalHours.includes('-')) {
        const parts = operationalHours.split('-');
        restaurant.operationalHours = {
          openTime: parts[0]?.trim() || '09:00',
          closeTime: parts[1]?.trim() || '23:00',
        };
      } else if (typeof operationalHours === 'object') {
        restaurant.operationalHours = operationalHours;
      }
    }
    if (restaurantImage !== undefined) restaurant.restaurantImage = restaurantImage;

    await restaurant.save();

    res.status(200).json({
      status: 'success',
      message: 'Restaurant profile updated successfully.',
      data: {
        restaurant,
      },
    });
  } catch (error) {
    console.error('Update Restaurant Profile Error:', error);
    next(error);
  }
};

module.exports = {
  getMyProfile,
  updateMyProfile,
};
