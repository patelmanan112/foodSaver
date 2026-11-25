const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const NGO = require('../models/NGO');
const generateToken = require('../utils/generateToken');

/**
 * @desc    Register a new user (Restaurant or NGO) and create their organization profile
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const {
      // Base user fields
      name,
      email,
      phone,
      password,
      role,
      profileImage,

      // Restaurant specific fields
      restaurantName,
      ownerName,
      contactPerson,
      FSSAILicenseNumber,
      pickupAddress,
      city,
      state,
      postalCode,
      geoCoordinates,
      operationalHours,

      // NGO specific fields
      organizationName,
      registrationNumber,
      registrationCertificateURL,
      taxExemption80G,
      taxExemption80GNumber,
      officeAddress,
      serviceAreas,
      operationalRadius,
      verificationDocumentURLs,
    } = req.body;

    // 1. Security Check: Never allow public registration of Admin accounts
    if (role === 'admin') {
      return res.status(403).json({
        status: 'fail',
        message: 'Security Alert: Administrator accounts cannot be created via public registration.',
      });
    }

    if (!role || !['restaurant', 'ngo'].includes(role)) {
      return res.status(400).json({
        status: 'fail',
        message: 'Valid user role is required. Allowed values are "restaurant" or "ngo".',
      });
    }

    // 2. Validate essential base fields
    if (!name || !email || !phone || !password) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide all required fields: name, email, phone, and password.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        status: 'fail',
        message: 'Password must be at least 6 characters long.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // 3. Check for existing user with this email
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({
        status: 'fail',
        message: 'An account with this email address is already registered.',
      });
    }

    // 4. Role-specific validation before user creation
    if (role === 'restaurant') {
      if (!restaurantName || !FSSAILicenseNumber || !pickupAddress || !city || !state || !postalCode) {
        return res.status(400).json({
          status: 'fail',
          message: 'Restaurant registration requires: restaurantName, FSSAILicenseNumber, pickupAddress, city, state, and postalCode.',
        });
      }
    } else if (role === 'ngo') {
      if (!organizationName || !registrationNumber || !registrationCertificateURL || !officeAddress || !city || !state || !postalCode) {
        return res.status(400).json({
          status: 'fail',
          message: 'NGO registration requires: organizationName, registrationNumber, registrationCertificateURL, officeAddress, city, state, and postalCode.',
        });
      }

      // Check for duplicate NGO registration number
      const existingNGO = await NGO.findOne({ registrationNumber: registrationNumber.trim() });
      if (existingNGO) {
        return res.status(400).json({
          status: 'fail',
          message: 'An NGO with this registration number is already registered.',
        });
      }
    }

    // 5. Create base User document
    // Restaurants start as 'pending' for license verification; NGOs always start 'pending' for admin review
    const newUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      password,
      role,
      profileImage: profileImage || '',
      isActive: true,
      isVerified: false,
      verificationStatus: 'pending',
    });

    // 6. Create associated profile based on role
    let profile = null;

    if (role === 'restaurant') {
      // Default coordinates to Bengaluru center if not provided during sign up
      const coords = geoCoordinates && Array.isArray(geoCoordinates.coordinates)
        ? geoCoordinates.coordinates
        : [77.5946, 12.9716];

      profile = await Restaurant.create({
        userId: newUser._id,
        restaurantName: restaurantName.trim(),
        ownerName: (ownerName || name).trim(),
        contactPerson: (contactPerson || name).trim(),
        FSSAILicenseNumber: FSSAILicenseNumber.trim(),
        phone: phone.trim(),
        email: normalizedEmail,
        pickupAddress: pickupAddress.trim(),
        city: city.trim(),
        state: state.trim(),
        postalCode: postalCode.trim(),
        geoCoordinates: {
          type: 'Point',
          coordinates: coords,
        },
        operationalHours: operationalHours || { openTime: '09:00', closeTime: '23:00' },
        verificationStatus: 'pending',
      });
    } else if (role === 'ngo') {
      const coords = geoCoordinates && Array.isArray(geoCoordinates.coordinates)
        ? geoCoordinates.coordinates
        : [77.5946, 12.9716];

      profile = await NGO.create({
        userId: newUser._id,
        organizationName: organizationName.trim(),
        registrationNumber: registrationNumber.trim(),
        registrationCertificateURL: registrationCertificateURL.trim(),
        taxExemption80G: Boolean(taxExemption80G),
        taxExemption80GNumber: taxExemption80GNumber ? taxExemption80GNumber.trim() : '',
        contactPerson: (contactPerson || name).trim(),
        phone: phone.trim(),
        email: normalizedEmail,
        officeAddress: officeAddress.trim(),
        city: city.trim(),
        state: state.trim(),
        postalCode: postalCode.trim(),
        serviceAreas: Array.isArray(serviceAreas) ? serviceAreas : [],
        operationalRadius: operationalRadius || 15,
        geoCoordinates: {
          type: 'Point',
          coordinates: coords,
        },
        verificationDocumentURLs: Array.isArray(verificationDocumentURLs) ? verificationDocumentURLs : [],
        verificationStatus: 'pending',
      });
    }

    // 7. Issue JWT token
    const token = generateToken(newUser._id, newUser.role);

    res.status(201).json({
      status: 'success',
      message: 'Account registered successfully. Verification is pending review.',
      token,
      data: {
        user: newUser.toSafeObject(),
        profile,
      },
    });
  } catch (error) {
    console.error('Registration Error:', error);
    next(error);
  }
};

/**
 * @desc    Authenticate user, verify password & return JWT token with profile
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 1. Validate inputs
    if (!email || !password) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide both email and password to log in.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // 2. Query user including hashed password field
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      return res.status(401).json({
        status: 'fail',
        message: 'Invalid credentials. Please verify your email and password.',
      });
    }

    // 3. Verify password match
    const isPasswordCorrect = await user.comparePassword(password);
    if (!isPasswordCorrect) {
      return res.status(401).json({
        status: 'fail',
        message: 'Invalid credentials. Please verify your email and password.',
      });
    }

    // 4. Ensure account is not deactivated
    if (!user.isActive) {
      return res.status(403).json({
        status: 'fail',
        message: 'Your account has been deactivated. Please contact FoodSaver administration.',
      });
    }

    // 5. Retrieve associated profile
    let profile = null;
    if (user.role === 'restaurant') {
      profile = await Restaurant.findOne({ userId: user._id });
    } else if (user.role === 'ngo') {
      profile = await NGO.findOne({ userId: user._id });
    }

    // 6. Issue JWT token
    const token = generateToken(user._id, user.role);

    res.status(200).json({
      status: 'success',
      message: 'Logged in successfully.',
      token,
      data: {
        user: user.toSafeObject(),
        profile,
      },
    });
  } catch (error) {
    console.error('Login Error:', error);
    next(error);
  }
};

/**
 * @desc    Get currently logged in user profile & organization data
 * @route   GET /api/auth/me
 * @access  Private (Requires JWT Bearer Token)
 */
const getMe = async (req, res, next) => {
  try {
    let profile = null;

    if (req.user.role === 'restaurant') {
      profile = req.restaurant || (await Restaurant.findOne({ userId: req.user._id }));
    } else if (req.user.role === 'ngo') {
      profile = req.ngo || (await NGO.findOne({ userId: req.user._id }));
    }

    res.status(200).json({
      status: 'success',
      data: {
        user: req.user.toSafeObject(),
        profile,
      },
    });
  } catch (error) {
    console.error('Get Profile Error:', error);
    next(error);
  }
};

/**
 * @desc    Update password for authenticated user
 * @route   PUT /api/auth/update-password
 * @access  Private (Requires JWT Bearer Token)
 */
const updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        status: 'fail',
        message: 'Both current password and new password are required.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        status: 'fail',
        message: 'New password must be at least 6 characters long.',
      });
    }

    // Query user with password field
    const user = await User.findById(req.user._id).select('+password');

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        status: 'fail',
        message: 'Current password provided is incorrect.',
      });
    }

    // Update password (pre-save hook will hash it with 12 rounds)
    user.password = newPassword;
    await user.save();

    // Reissue token
    const token = generateToken(user._id, user.role);

    res.status(200).json({
      status: 'success',
      message: 'Password updated successfully.',
      token,
    });
  } catch (error) {
    console.error('Update Password Error:', error);
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  updatePassword,
};
