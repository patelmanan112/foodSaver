const mongoose = require('mongoose');

// Standard 14-digit FSSAI license regex
const FSSAI_REGEX = /^[0-9]{14}$/;
const PHONE_REGEX = /^\+?[0-9]{10,15}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const restaurantSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required.'],
      unique: true,
      index: true,
    },
    restaurantName: {
      type: String,
      required: [true, 'Restaurant name is required.'],
      trim: true,
      minlength: [2, 'Restaurant name must be at least 2 characters long.'],
      maxlength: [120, 'Restaurant name cannot exceed 120 characters.'],
    },
    ownerName: {
      type: String,
      required: [true, 'Owner name is required.'],
      trim: true,
    },
    contactPerson: {
      type: String,
      required: [true, 'Contact person name is required.'],
      trim: true,
    },
    FSSAILicenseNumber: {
      type: String,
      required: [true, 'FSSAI License number is required for food safety verification.'],
      trim: true,
      match: [FSSAI_REGEX, 'FSSAI License must be a valid 14-digit registration number.'],
    },
    phone: {
      type: String,
      required: [true, 'Contact phone number is required.'],
      trim: true,
      match: [PHONE_REGEX, 'Please provide a valid phone number (10 to 15 digits).'],
    },
    email: {
      type: String,
      required: [true, 'Restaurant contact email is required.'],
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address.'],
    },
    pickupAddress: {
      type: String,
      required: [true, 'Physical pickup address is required.'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required.'],
      trim: true,
      index: true,
    },
    state: {
      type: String,
      required: [true, 'State is required.'],
      trim: true,
    },
    postalCode: {
      type: String,
      required: [true, 'Postal code is required.'],
      trim: true,
    },
    geoCoordinates: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      // Coordinates format: [longitude, latitude]
      coordinates: {
        type: [Number],
        required: [true, 'Geographical coordinates [longitude, latitude] are required.'],
        validate: {
          validator: function (coords) {
            return (
              Array.isArray(coords) &&
              coords.length === 2 &&
              coords[0] >= -180 &&
              coords[0] <= 180 && // Longitude
              coords[1] >= -90 &&
              coords[1] <= 90 // Latitude
            );
          },
          message: 'Invalid coordinates. Must be [longitude (-180 to 180), latitude (-90 to 90)].',
        },
      },
    },
    operationalHours: {
      openTime: {
        type: String,
        default: '09:00',
        trim: true,
      },
      closeTime: {
        type: String,
        default: '23:00',
        trim: true,
      },
    },
    restaurantImage: {
      type: String,
      default: '',
      trim: true,
    },
    verificationStatus: {
      type: String,
      enum: {
        values: ['pending', 'approved', 'rejected'],
        message: '{VALUE} is not a valid verification status.',
      },
      default: 'pending',
      index: true,
    },
    rejectionReason: {
      type: String,
      default: '',
      trim: true,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    totalMealsDonated: {
      type: Number,
      default: 0,
      min: 0,
    },
    achievementBadges: [
      {
        badgeName: { type: String, trim: true },
        awardedAt: { type: Date, default: Date.now },
        description: { type: String, trim: true },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// 2dsphere index for location-based nearby food discovery
restaurantSchema.index({ geoCoordinates: '2dsphere' });

// Compound index for administrative management
restaurantSchema.index({ city: 1, verificationStatus: 1 });

const Restaurant = mongoose.model('Restaurant', restaurantSchema);

module.exports = Restaurant;
