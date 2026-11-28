const mongoose = require('mongoose');
const crypto = require('crypto');
const FoodListing = require('../models/FoodListing');
const Restaurant = require('../models/Restaurant');
const NGO = require('../models/NGO');
const Notification = require('../models/Notification');

/**
 * @desc    Create a new surplus food listing
 * @route   POST /api/food-listings
 * @access  Private (Restaurant only)
 */
const createFoodListing = async (req, res, next) => {
  try {
    const {
      foodName,
      description,
      foodCategory,
      quantity,
      quantityUnit,
      imageURL,
      preparationTime,
      pickupStartTime,
      pickupDeadline,
      storageCondition,
      allergens,
      packagingDetails,
      foodSafetyNotes,
    } = req.body;

    // 1. Ensure restaurant profile exists for this authenticated user
    const restaurant = await Restaurant.findOne({ userId: req.user._id });
    if (!restaurant) {
      return res.status(404).json({
        status: 'fail',
        message: 'Restaurant profile not found for this user account.',
      });
    }

    // 2. Validate mandatory safety and listing fields
    if (!foodName || !description || !foodCategory || !quantity || !preparationTime || !pickupDeadline || !storageCondition) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide all mandatory fields: foodName, description, foodCategory, quantity, preparationTime, pickupDeadline, and storageCondition.',
      });
    }

    const prepDate = new Date(preparationTime);
    const startDate = pickupStartTime ? new Date(pickupStartTime) : new Date();
    const deadlineDate = new Date(pickupDeadline);
    const now = new Date();

    // 3. Strict Food Safety Validation
    if (isNaN(prepDate.getTime()) || isNaN(deadlineDate.getTime())) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid date format provided for preparation time or pickup deadline.',
      });
    }

    if (deadlineDate <= prepDate) {
      return res.status(400).json({
        status: 'fail',
        message: 'Food Safety Violation: Pickup deadline must be later than food preparation time.',
      });
    }

    if (deadlineDate <= now) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid Pickup Deadline: Deadline cannot be set in the past.',
      });
    }

    if (Number(quantity) <= 0) {
      return res.status(400).json({
        status: 'fail',
        message: 'Quantity must be at least 1 unit or meal.',
      });
    }

    // 4. Create FoodListing with restaurant's geo-coordinates mirrored for fast spatial queries
    const defaultCoords = [77.5946, 12.9716];
    const coords =
      restaurant.geoCoordinates?.coordinates &&
      Array.isArray(restaurant.geoCoordinates.coordinates) &&
      restaurant.geoCoordinates.coordinates.length === 2
        ? restaurant.geoCoordinates.coordinates
        : defaultCoords;

    const foodListing = await FoodListing.create({
      restaurantId: restaurant._id,
      foodName: foodName.trim(),
      description: description.trim(),
      foodCategory,
      quantity: Number(quantity),
      quantityUnit: quantityUnit || 'meals',
      imageURL: imageURL || '',
      preparationTime: prepDate,
      pickupStartTime: startDate,
      pickupDeadline: deadlineDate,
      storageCondition,
      allergens: Array.isArray(allergens) ? allergens : [],
      packagingDetails: packagingDetails || 'Standard food container',
      foodSafetyNotes: foodSafetyNotes || '',
      status: 'available',
      location: {
        type: 'Point',
        coordinates: coords,
      },
    });

    res.status(201).json({
      status: 'success',
      message: 'Surplus food listing published successfully! Nearby verified NGOs can now claim it.',
      data: {
        foodListing,
      },
    });
  } catch (error) {
    console.error('Create Food Listing Error:', error);
    next(error);
  }
};

/**
 * @desc    Get all listings created by the logged-in restaurant
 * @route   GET /api/food-listings/my-listings
 * @access  Private (Restaurant only)
 */
const getMyFoodListings = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ userId: req.user._id });
    if (!restaurant) {
      return res.status(404).json({
        status: 'fail',
        message: 'Restaurant profile not found.',
      });
    }

    const { status } = req.query;
    const filter = { restaurantId: restaurant._id };

    if (status) {
      filter.status = status;
    }

    const listings = await FoodListing.find(filter).sort({ createdAt: -1 });

    // Auto-update expired listings in background if deadline has passed
    const now = new Date();
    const updatedListings = listings.map((item) => {
      if (item.status === 'available' && item.pickupDeadline < now) {
        item.status = 'expired';
        item.save().catch((e) => console.error('Auto-expire error:', e));
      }
      return item;
    });

    res.status(200).json({
      status: 'success',
      results: updatedListings.length,
      data: {
        listings: updatedListings,
      },
    });
  } catch (error) {
    console.error('Get My Listings Error:', error);
    next(error);
  }
};

/**
 * @desc    Get available surplus food feed for discovery
 * @route   GET /api/food-listings/available
 * @access  Private (NGO or authenticated users)
 */
const getAvailableFoodListings = async (req, res, next) => {
  try {
    const {
      search,
      category,
      storageCondition,
      longitude,
      latitude,
      radiusKm,
      page = 1,
      limit = 10,
    } = req.query;

    const now = new Date();

    // 1. Base filter: status must be 'available' and pickupDeadline must be in the future
    const filter = {
      status: 'available',
      pickupDeadline: { $gt: now },
    };

    // 2. Search query (foodName or description)
    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      filter.$or = [{ foodName: searchRegex }, { description: searchRegex }];
    }

    // 3. Category filter ('veg', 'non_veg', 'vegan', 'other' or comma-separated)
    if (category && category !== 'all') {
      const categories = category.split(',').map((c) => c.trim());
      filter.foodCategory = { $in: categories };
    }

    // 4. Storage condition filter
    if (storageCondition && storageCondition !== 'all') {
      filter.storageCondition = storageCondition;
    }

    // 5. Geospatial distance filter if valid coordinates provided
    const lng = parseFloat(longitude);
    const lat = parseFloat(latitude);
    const radius = parseFloat(radiusKm) || 15; // default 15 km

    const hasValidCoords =
      !isNaN(lng) && !isNaN(lat) && lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90;

    if (hasValidCoords) {
      filter.location = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [lng, lat],
          },
          $maxDistance: radius * 1000, // convert km to meters
        },
      };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    let query = FoodListing.find(filter).populate({
      path: 'restaurantId',
      select:
        'restaurantName ownerName phone email pickupAddress city state postalCode operationalHours restaurantImage FSSAILicenseNumber',
    });

    // When $near is not active, sort urgent donations first (soonest pickupDeadline)
    if (!hasValidCoords) {
      query = query.sort({ pickupDeadline: 1, createdAt: -1 });
    }

    const countFilter = hasValidCoords ? { ...filter, location: undefined } : filter;

    const [listings, totalCount] = await Promise.all([
      query.skip(skip).limit(limitNum),
      FoodListing.countDocuments(countFilter),
    ]);

    res.status(200).json({
      status: 'success',
      results: listings.length,
      totalCount,
      totalPages: Math.ceil(totalCount / limitNum) || 1,
      currentPage: pageNum,
      data: {
        listings,
      },
    });
  } catch (error) {
    console.error('Get Available Food Listings Error:', error);
    next(error);
  }
};

/**
 * @desc    Claim an available surplus food listing
 * @route   POST /api/food-listings/:id/claim
 * @access  Private (NGO only, approved)
 */
const claimFoodListing = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { claimNotes } = req.body;

    // 1. Ensure authenticated user is an NGO and has an NGO profile
    const ngo = await NGO.findOne({ userId: req.user._id });
    if (!ngo) {
      return res.status(404).json({
        status: 'fail',
        message: 'NGO organization profile not found for this user account.',
      });
    }

    // 2. Validate listing ID format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid food listing ID provided.',
      });
    }

    const now = new Date();

    // Generate secure 6-digit verification code with FS- prefix (Phase 8 Handshake)
    const pinNumber = Math.floor(100000 + Math.random() * 900000).toString();
    const pickupCode = `FS-${pinNumber}`;

    // Cryptographic signature for QR code
    const qrData = {
      listingId: id,
      claimedBy: ngo._id.toString(),
      pickupCode,
      createdAt: now.toISOString(),
    };
    const signature = crypto
      .createHmac('sha256', process.env.JWT_SECRET || 'foodsaver_qr_secret_2026')
      .update(JSON.stringify(qrData))
      .digest('hex');
    const signedQrToken = Buffer.from(JSON.stringify({ ...qrData, sig: signature })).toString('base64');

    // 3. Atomic conditional claim update to prevent race conditions & duplicate claims
    const listing = await FoodListing.findOneAndUpdate(
      {
        _id: id,
        status: 'available',
        pickupDeadline: { $gt: now },
      },
      {
        $set: {
          status: 'reserved',
          claimedBy: ngo._id,
          claimedAt: now,
          claimNotes: (claimNotes || '').trim(),
          pickupCode,
          pickupQrPayload: signedQrToken,
        },
      },
      { new: true }
    ).populate({
      path: 'restaurantId',
      select:
        'restaurantName ownerName phone email pickupAddress city state postalCode operationalHours FSSAILicenseNumber',
    });

    // 4. If atomic update returned null, determine precise reason for descriptive error
    if (!listing) {
      const existingListing = await FoodListing.findById(id);
      if (!existingListing) {
        return res.status(404).json({
          status: 'fail',
          message: 'Food listing not found.',
        });
      }

      if (existingListing.pickupDeadline <= now || existingListing.status === 'expired') {
        return res.status(400).json({
          status: 'fail',
          message:
            'Food Safety Alert: The pickup deadline for this food donation has passed. It cannot be claimed.',
        });
      }

      if (existingListing.status === 'reserved') {
        return res.status(409).json({
          status: 'fail',
          message: 'Conflict: This food donation has just been claimed by another NGO.',
        });
      }

      if (existingListing.status === 'completed') {
        return res.status(400).json({
          status: 'fail',
          message: 'This food donation pickup has already been completed.',
        });
      }

      return res.status(400).json({
        status: 'fail',
        message: 'This food listing is currently not available for claiming.',
      });
    }

    // 5. Dispatch async in-app notification to restaurant owner (Phase 11)
    try {
      const restOwner = await Restaurant.findById(listing.restaurantId).select('userId');
      if (restOwner?.userId) {
        Notification.create({
          recipientUserId: restOwner.userId,
          title: 'Donation Claimed! 🤝',
          message: `${ngo.organizationName} has claimed "${listing.foodName}". Please prepare for pickup handoff.`,
          type: 'claim_alert',
          relatedListingId: listing._id,
        }).catch((e) => console.error('Notification dispatch error:', e));
      }
    } catch (e) {
      console.warn('Could not dispatch claim notification:', e);
    }

    res.status(200).json({
      status: 'success',
      message:
        'Surplus food listing successfully claimed! Please coordinate pickup with the restaurant before the deadline.',
      data: {
        listing,
      },
    });
  } catch (error) {
    console.error('Claim Food Listing Error:', error);
    next(error);
  }
};

/**
 * @desc    Get all claims belonging to the authenticated NGO
 * @route   GET /api/food-listings/ngo/my-claims
 * @access  Private (NGO only)
 */
const getNgoClaims = async (req, res, next) => {
  try {
    const ngo = await NGO.findOne({ userId: req.user._id });
    if (!ngo) {
      return res.status(404).json({
        status: 'fail',
        message: 'NGO profile not found.',
      });
    }

    const { status, page = 1, limit = 20 } = req.query;
    const filter = { claimedBy: ngo._id };

    if (status) {
      filter.status = status; // e.g. 'reserved' (active) or 'completed'
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [claims, totalCount] = await Promise.all([
      FoodListing.find(filter)
        .sort({ claimedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate({
          path: 'restaurantId',
          select:
            'restaurantName ownerName phone email pickupAddress city state postalCode operationalHours FSSAILicenseNumber',
        }),
      FoodListing.countDocuments(filter),
    ]);

    res.status(200).json({
      status: 'success',
      results: claims.length,
      totalCount,
      currentPage: pageNum,
      totalPages: Math.ceil(totalCount / limitNum) || 1,
      data: {
        claims,
      },
    });
  } catch (error) {
    console.error('Get NGO Claims Error:', error);
    next(error);
  }
};

/**
 * @desc    Cancel an active claim by the NGO
 * @route   POST /api/food-listings/:id/cancel-claim
 * @access  Private (NGO only)
 */
const cancelNgoClaim = async (req, res, next) => {
  try {
    const { id } = req.params;

    const ngo = await NGO.findOne({ userId: req.user._id });
    if (!ngo) {
      return res.status(404).json({
        status: 'fail',
        message: 'NGO profile not found.',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid food listing ID provided.',
      });
    }

    const listing = await FoodListing.findById(id);
    if (!listing) {
      return res.status(404).json({
        status: 'fail',
        message: 'Food listing not found.',
      });
    }

    // Ensure the claim belongs to this NGO
    if (!listing.claimedBy || listing.claimedBy.toString() !== ngo._id.toString()) {
      return res.status(403).json({
        status: 'fail',
        message: 'Unauthorized: You can only cancel claims made by your own NGO organization.',
      });
    }

    // Must be in reserved state to be cancelled
    if (listing.status !== 'reserved') {
      return res.status(400).json({
        status: 'fail',
        message: `Cannot cancel claim. The listing status is currently "${listing.status}".`,
      });
    }

    const now = new Date();
    let updatedStatus = 'available';

    if (listing.pickupDeadline <= now) {
      updatedStatus = 'expired';
    }

    listing.status = updatedStatus;
    listing.claimedBy = null;
    listing.claimedAt = null;
    listing.claimNotes = '';
    listing.pickupCode = null;
    listing.pickupQrPayload = '';
    await listing.save();

    res.status(200).json({
      status: 'success',
      message:
        updatedStatus === 'available'
          ? 'Claim successfully cancelled. The food donation has been released back to available listings.'
          : 'Claim cancelled. Since the pickup deadline has passed, the listing has been marked as expired.',
      data: {
        listing,
      },
    });
  } catch (error) {
    console.error('Cancel Claim Error:', error);
    next(error);
  }
};

/**
 * @desc    Get dashboard statistics for the logged-in NGO
 * @route   GET /api/food-listings/ngo/stats
 * @access  Private (NGO only)
 */
const getNgoStats = async (req, res, next) => {
  try {
    const ngo = await NGO.findOne({ userId: req.user._id });
    if (!ngo) {
      return res.status(404).json({
        status: 'fail',
        message: 'NGO profile not found.',
      });
    }

    const now = new Date();
    const urgentThreshold = new Date(now.getTime() + 3 * 60 * 60 * 1000);

    const [
      activeClaimsCount,
      completedPickupsCount,
      availableNearbyCount,
      urgentDonationsCount,
      claimedListings,
    ] = await Promise.all([
      FoodListing.countDocuments({ claimedBy: ngo._id, status: 'reserved' }),
      FoodListing.countDocuments({ claimedBy: ngo._id, status: 'completed' }),
      FoodListing.countDocuments({ status: 'available', pickupDeadline: { $gt: now } }),
      FoodListing.countDocuments({
        status: 'available',
        pickupDeadline: { $gt: now, $lte: urgentThreshold },
      }),
      FoodListing.find({
        claimedBy: ngo._id,
        status: { $in: ['reserved', 'completed'] },
      }).select('quantity quantityUnit status'),
    ]);

    let estimatedMealsReceived = 0;
    claimedListings.forEach((item) => {
      if (item.quantityUnit === 'kg') {
        estimatedMealsReceived += Math.round(item.quantity * 2);
      } else {
        estimatedMealsReceived += item.quantity;
      }
    });

    res.status(200).json({
      status: 'success',
      data: {
        organizationName: ngo.organizationName,
        activeClaimsCount,
        completedPickupsCount,
        availableNearbyCount,
        urgentDonationsCount,
        estimatedMealsReceived,
        operationalRadiusKm: ngo.operationalRadius || 15,
        verificationStatus: ngo.verificationStatus,
      },
    });
  } catch (error) {
    console.error('Get NGO Stats Error:', error);
    next(error);
  }
};

/**
 * @desc    Get details of a single food listing
 * @route   GET /api/food-listings/:id
 * @access  Private
 */
const getFoodListingById = async (req, res, next) => {
  try {
    const listing = await FoodListing.findById(req.params.id)
      .populate({
        path: 'restaurantId',
        select:
          'restaurantName ownerName phone email pickupAddress city state postalCode FSSAILicenseNumber operationalHours restaurantImage',
      })
      .populate({
        path: 'claimedBy',
        select: 'organizationName contactPerson phone email officeAddress city state postalCode',
      });

    if (!listing) {
      return res.status(404).json({
        status: 'fail',
        message: 'Food listing not found.',
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        listing,
      },
    });
  } catch (error) {
    console.error('Get Listing Detail Error:', error);
    next(error);
  }
};

/**
 * @desc    Cancel/delete an available food listing
 * @route   DELETE /api/food-listings/:id
 * @access  Private (Restaurant only)
 */
const deleteFoodListing = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ userId: req.user._id });
    if (!restaurant) {
      return res.status(404).json({
        status: 'fail',
        message: 'Restaurant profile not found.',
      });
    }

    const listing = await FoodListing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({
        status: 'fail',
        message: 'Food listing not found.',
      });
    }

    // Ensure the listing belongs to this restaurant
    if (listing.restaurantId.toString() !== restaurant._id.toString()) {
      return res.status(403).json({
        status: 'fail',
        message: 'Unauthorized: You can only delete your own food listings.',
      });
    }

    // Cannot delete if already reserved or completed
    if (listing.status === 'reserved' || listing.status === 'completed') {
      return res.status(400).json({
        status: 'fail',
        message: `Cannot delete listing. Food is already in "${listing.status}" state by an assigned NGO.`,
      });
    }

    await FoodListing.findByIdAndDelete(req.params.id);

    res.status(200).json({
      status: 'success',
      message: 'Food listing removed successfully.',
    });
  } catch (error) {
    console.error('Delete Listing Error:', error);
    next(error);
  }
};

/**
 * @desc    Get dashboard statistics for the logged-in restaurant
 * @route   GET /api/food-listings/restaurant/stats
 * @access  Private (Restaurant only)
 */
const getRestaurantStats = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ userId: req.user._id });
    if (!restaurant) {
      return res.status(404).json({
        status: 'fail',
        message: 'Restaurant profile not found.',
      });
    }

    const now = new Date();

    const [activeCount, completedCount, totalListingsCount] = await Promise.all([
      FoodListing.countDocuments({
        restaurantId: restaurant._id,
        status: 'available',
        pickupDeadline: { $gt: now },
      }),
      FoodListing.countDocuments({ restaurantId: restaurant._id, status: 'completed' }),
      FoodListing.countDocuments({ restaurantId: restaurant._id }),
    ]);

    const totalMealsDonated = restaurant.totalMealsDonated || 0;
    const estimatedCO2PreventedKg = (totalMealsDonated * 1.5).toFixed(1);

    const badges = [];
    if (totalMealsDonated >= 10)
      badges.push({ id: 'bronze', name: 'Zero Waste Starter', icon: 'shield-check', color: '#CD7F32' });
    if (totalMealsDonated >= 50)
      badges.push({ id: 'silver', name: 'Community Hunger Hero', icon: 'medal', color: '#C0C0C0' });
    if (totalMealsDonated >= 200)
      badges.push({ id: 'gold', name: 'Sustainability Champion', icon: 'trophy', color: '#FFD700' });

    res.status(200).json({
      status: 'success',
      data: {
        restaurantName: restaurant.restaurantName,
        totalMealsDonated,
        activeListingsCount: activeCount,
        completedDonationsCount: completedCount,
        totalListingsCount,
        estimatedCO2PreventedKg,
        badges,
        verificationStatus: restaurant.verificationStatus,
      },
    });
  } catch (error) {
    console.error('Restaurant Stats Error:', error);
    next(error);
  }
};

/**
 * @desc    Get secure pickup QR pass and PIN code for a reserved claim
 * @route   GET /api/food-listings/:id/pickup-pass
 * @access  Private (Claiming NGO or Owning Restaurant)
 */
const getPickupPass = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid food listing ID provided.',
      });
    }

    const listing = await FoodListing.findById(id)
      .populate({
        path: 'restaurantId',
        select:
          'restaurantName ownerName phone email pickupAddress city state postalCode operationalHours FSSAILicenseNumber',
      })
      .populate({
        path: 'claimedBy',
        select: 'organizationName contactPerson phone email registrationNumber',
      });

    if (!listing) {
      return res.status(404).json({
        status: 'fail',
        message: 'Food listing not found.',
      });
    }

    // Verify user authorization: must be either the claiming NGO, the owning restaurant, or an Admin
    const isOwner =
      req.restaurant && listing.restaurantId?._id?.toString() === req.restaurant._id.toString();
    const isClaimer =
      req.ngo && listing.claimedBy?._id?.toString() === req.ngo._id.toString();

    if (!isOwner && !isClaimer && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'fail',
        message: 'Unauthorized: You do not have permission to access this pickup verification pass.',
      });
    }

    const qrDataToEncode = listing.pickupQrPayload || listing.pickupCode || `FS-${listing._id}`;
    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrDataToEncode)}`;

    res.status(200).json({
      status: 'success',
      data: {
        listingId: listing._id,
        foodName: listing.foodName,
        quantity: listing.quantity,
        quantityUnit: listing.quantityUnit,
        storageCondition: listing.storageCondition,
        status: listing.status,
        pickupCode: listing.pickupCode,
        pickupQrPayload: listing.pickupQrPayload,
        qrImageUrl,
        pickupDeadline: listing.pickupDeadline,
        claimedAt: listing.claimedAt,
        pickedUpAt: listing.pickedUpAt,
        restaurant: listing.restaurantId,
        claimedBy: listing.claimedBy,
      },
    });
  } catch (error) {
    console.error('Get Pickup Pass Error:', error);
    next(error);
  }
};

/**
 * @desc    Verify NGO pickup pass via QR scan or 6-digit PIN and complete transaction
 * @route   POST /api/food-listings/:id/verify-pickup
 * @access  Private (Restaurant only)
 */
const verifyPickupHandshake = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { code, qrPayload } = req.body;

    const restaurant = await Restaurant.findOne({ userId: req.user._id });
    if (!restaurant) {
      return res.status(404).json({
        status: 'fail',
        message: 'Restaurant profile not found for this account.',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid food listing ID provided.',
      });
    }

    const listing = await FoodListing.findById(id).populate('claimedBy');
    if (!listing) {
      return res.status(404).json({
        status: 'fail',
        message: 'Food listing not found.',
      });
    }

    // 1. Verify listing ownership
    if (listing.restaurantId.toString() !== restaurant._id.toString()) {
      return res.status(403).json({
        status: 'fail',
        message: 'Unauthorized: You can only verify pickups for your own food listings.',
      });
    }

    // 2. Prevent duplicate completion / replay fraud
    if (listing.status === 'completed') {
      return res.status(400).json({
        status: 'fail',
        message: 'Pickup Fraud Prevention: This food listing has already been verified and marked as completed.',
      });
    }

    if (listing.status !== 'reserved') {
      return res.status(400).json({
        status: 'fail',
        message: `Cannot verify pickup. Listing is currently in "${listing.status}" state (must be reserved).`,
      });
    }

    // 3. Handshake Verification (Check 6-digit code or QR token payload)
    let isCodeValid = false;

    if (code) {
      const normalizedInput = code.trim().toUpperCase().replace(/\s+/g, '');
      const expectedCode = (listing.pickupCode || '').toUpperCase();
      if (
        normalizedInput === expectedCode ||
        `FS-${normalizedInput}` === expectedCode ||
        normalizedInput === expectedCode.replace('FS-', '')
      ) {
        isCodeValid = true;
      }
    }

    if (!isCodeValid && qrPayload) {
      try {
        const decoded = JSON.parse(Buffer.from(qrPayload.trim(), 'base64').toString('utf8'));
        if (decoded.listingId === id && decoded.pickupCode === listing.pickupCode) {
          isCodeValid = true;
        }
      } catch (e) {
        if (qrPayload.trim() === listing.pickupQrPayload || qrPayload.trim() === listing.pickupCode) {
          isCodeValid = true;
        }
      }
    }

    if (!isCodeValid) {
      return res.status(400).json({
        status: 'fail',
        message: 'Verification Failed: The pickup PIN or QR code does not match this reservation pass.',
      });
    }

    const now = new Date();
    const mealsCount =
      listing.quantityUnit === 'kg' ? Math.round(listing.quantity * 2) : Number(listing.quantity);

    // 4. Atomic Transition and Credit Updates
    listing.status = 'completed';
    listing.pickedUpAt = now;

    // Credit Restaurant
    restaurant.totalMealsDonated = (restaurant.totalMealsDonated || 0) + mealsCount;
    const totalDonated = restaurant.totalMealsDonated;
    if (totalDonated >= 10 && !restaurant.achievementBadges.some((b) => b.badgeName === 'Zero Waste Starter')) {
      restaurant.achievementBadges.push({
        badgeName: 'Zero Waste Starter',
        description: 'Donated over 10 surplus meals.',
      });
    }
    if (totalDonated >= 50 && !restaurant.achievementBadges.some((b) => b.badgeName === 'Community Hunger Hero')) {
      restaurant.achievementBadges.push({
        badgeName: 'Community Hunger Hero',
        description: 'Donated over 50 surplus meals.',
      });
    }
    if (totalDonated >= 200 && !restaurant.achievementBadges.some((b) => b.badgeName === 'Sustainability Champion')) {
      restaurant.achievementBadges.push({
        badgeName: 'Sustainability Champion',
        description: 'Donated over 200 surplus meals.',
      });
    }

    // Credit NGO
    let ngo = null;
    if (listing.claimedBy) {
      ngo = await NGO.findById(listing.claimedBy);
      if (ngo) {
        ngo.totalMealsDistributed = (ngo.totalMealsDistributed || 0) + mealsCount;
      }
    }

    // Persist with Mongoose session transaction if replica set supports it, with graceful fallback
    let session = null;
    try {
      session = await mongoose.startSession();
      session.startTransaction();
      await listing.save({ session });
      await restaurant.save({ session });
      if (ngo) await ngo.save({ session });
      await session.commitTransaction();
    } catch (txErr) {
      if (session && session.inTransaction && session.inTransaction()) {
        await session.abortTransaction();
      }
      // If transactions are not supported (e.g. standalone Mongo dev instance), execute sequential save
      if (txErr.message && txErr.message.includes('Transactions are not supported')) {
        await listing.save();
        await restaurant.save();
        if (ngo) await ngo.save();
      } else {
        throw txErr;
      }
    } finally {
      if (session) {
        session.endSession();
      }
    }

    // Dispatch async in-app notification to NGO (Phase 11)
    if (ngo?.userId) {
      Notification.create({
        recipientUserId: ngo.userId,
        title: 'Pickup Confirmed! 🎉',
        message: `Handshake verified with ${restaurant.restaurantName}. ${mealsCount} meals safely received!`,
        type: 'pickup_verified',
        relatedListingId: listing._id,
      }).catch((e) => console.error('Notification dispatch error:', e));
    }

    res.status(200).json({
      status: 'success',
      message: `Pickup verified successfully! ${mealsCount} meals safely handed over to ${
        listing.claimedBy?.organizationName || 'NGO'
      }.`,
      data: {
        listing,
        mealsRescued: mealsCount,
        restaurantTotalMeals: restaurant.totalMealsDonated,
      },
    });
  } catch (error) {
    console.error('Verify Pickup Error:', error);
    next(error);
  }
};

/**
 * Helper: Haversine distance calculation in kilometers
 */
function calculateHaversineDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's mean radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * @desc    Get geospatial map pins of active surplus food listings within radius
 * @route   GET /api/food-listings/map-pins
 * @access  Private (NGO & Restaurant)
 */
const getMapPins = async (req, res, next) => {
  try {
    const { latitude, longitude, radiusKm = 25, category, storageCondition } = req.query;

    const now = new Date();
    const filter = {
      status: 'available',
      pickupDeadline: { $gt: now },
    };

    if (category && category !== 'all') {
      filter.foodCategory = category;
    }

    if (storageCondition && storageCondition !== 'all') {
      filter.storageCondition = storageCondition;
    }

    const hasCoords =
      latitude !== undefined &&
      longitude !== undefined &&
      !isNaN(Number(latitude)) &&
      !isNaN(Number(longitude));

    const radius = Math.min(Math.max(Number(radiusKm) || 25, 1), 100);

    if (hasCoords) {
      const lat = Number(latitude);
      const lng = Number(longitude);
      filter.location = {
        $geoWithin: {
          $centerSphere: [[lng, lat], radius / 6378.1],
        },
      };
    }

    const listings = await FoodListing.find(filter)
      .populate({
        path: 'restaurantId',
        select:
          'restaurantName ownerName phone email pickupAddress city state postalCode operationalHours geoCoordinates restaurantImage',
      })
      .sort({ pickupDeadline: 1 })
      .limit(100);

    const userLat = hasCoords ? Number(latitude) : null;
    const userLng = hasCoords ? Number(longitude) : null;

    const pins = listings.map((listing) => {
      const coords = listing.location?.coordinates || [77.2090, 28.6139];
      const listingLng = coords[0];
      const listingLat = coords[1];

      let distanceKm = null;
      if (userLat !== null && userLng !== null) {
        distanceKm = calculateHaversineDistanceKm(userLat, userLng, listingLat, listingLng);
      }

      const msToDeadline = new Date(listing.pickupDeadline).getTime() - now.getTime();
      const minutesRemaining = Math.max(0, Math.round(msToDeadline / 60000));
      const isUrgent = minutesRemaining <= 120;

      return {
        _id: listing._id,
        foodName: listing.foodName,
        description: listing.description,
        foodCategory: listing.foodCategory,
        quantity: listing.quantity,
        quantityUnit: listing.quantityUnit,
        storageCondition: listing.storageCondition,
        allergens: listing.allergens,
        imageURL: listing.imageURL,
        pickupDeadline: listing.pickupDeadline,
        isUrgent,
        urgencyMinutes: minutesRemaining,
        coordinates: [listingLng, listingLat],
        distanceKm,
        restaurant: {
          _id: listing.restaurantId?._id,
          restaurantName: listing.restaurantId?.restaurantName || 'Verified Partner',
          pickupAddress: listing.restaurantId?.pickupAddress || '',
          city: listing.restaurantId?.city || '',
          phone: listing.restaurantId?.phone || '',
          operationalHours: listing.restaurantId?.operationalHours || '',
          restaurantImage: listing.restaurantId?.restaurantImage || '',
        },
      };
    });

    res.status(200).json({
      status: 'success',
      results: pins.length,
      data: {
        pins,
        center: hasCoords ? [Number(longitude), Number(latitude)] : null,
        radiusKm: radius,
      },
    });
  } catch (error) {
    console.error('Get Map Pins Error:', error);
    next(error);
  }
};

/**
 * @desc    Get nearby verified NGOs for partner network discovery
 * @route   GET /api/food-listings/nearby-ngos
 * @access  Private (Restaurant & NGO)
 */
const getNearbyNgos = async (req, res, next) => {
  try {
    const { latitude, longitude, radiusKm = 25 } = req.query;

    const filter = {
      verificationStatus: 'approved',
    };

    const hasCoords =
      latitude !== undefined &&
      longitude !== undefined &&
      !isNaN(Number(latitude)) &&
      !isNaN(Number(longitude));

    const radius = Math.min(Math.max(Number(radiusKm) || 25, 1), 100);

    if (hasCoords) {
      const lat = Number(latitude);
      const lng = Number(longitude);
      filter.geoCoordinates = {
        $geoWithin: {
          $centerSphere: [[lng, lat], radius / 6378.1],
        },
      };
    }

    const ngos = await NGO.find(filter)
      .select(
        'organizationName contactPerson phone email officeAddress city state serviceAreas operationalRadius geoCoordinates totalMealsDistributed'
      )
      .limit(50);

    const userLat = hasCoords ? Number(latitude) : null;
    const userLng = hasCoords ? Number(longitude) : null;

    const ngoPins = ngos.map((ngo) => {
      const coords = ngo.geoCoordinates?.coordinates || [77.2090, 28.6139];
      let distanceKm = null;
      if (userLat !== null && userLng !== null) {
        distanceKm = calculateHaversineDistanceKm(userLat, userLng, coords[1], coords[0]);
      }

      return {
        _id: ngo._id,
        organizationName: ngo.organizationName,
        contactPerson: ngo.contactPerson,
        phone: ngo.phone,
        email: ngo.email,
        officeAddress: ngo.officeAddress,
        city: ngo.city,
        serviceAreas: ngo.serviceAreas,
        operationalRadius: ngo.operationalRadius,
        totalMealsDistributed: ngo.totalMealsDistributed || 0,
        coordinates: coords,
        distanceKm,
      };
    });

    res.status(200).json({
      status: 'success',
      results: ngoPins.length,
      data: {
        ngos: ngoPins,
      },
    });
  } catch (error) {
    console.error('Get Nearby NGOs Error:', error);
    next(error);
  }
};

module.exports = {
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
};
