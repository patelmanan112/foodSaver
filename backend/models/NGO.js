const mongoose = require('mongoose');

const PHONE_REGEX = /^\+?[0-9]{10,15}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ngoSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required.'],
      unique: true,
      index: true,
    },
    organizationName: {
      type: String,
      required: [true, 'NGO/Organization name is required.'],
      trim: true,
      minlength: [2, 'Organization name must be at least 2 characters long.'],
      maxlength: [150, 'Organization name cannot exceed 150 characters.'],
    },
    registrationNumber: {
      type: String,
      required: [true, 'NGO official registration number (Trust/Society/Section 8) is required.'],
      unique: true,
      trim: true,
      index: true,
    },
    registrationCertificateURL: {
      type: String,
      required: [true, 'Registration certificate document URL is required for verification.'],
      trim: true,
    },
    taxExemption80G: {
      type: Boolean,
      default: false, // Optional: Not all registered NGOs have 80G tax exemption initially
    },
    taxExemption80GNumber: {
      type: String,
      default: '',
      trim: true,
    },
    contactPerson: {
      type: String,
      required: [true, 'Authorized contact person name is required.'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Contact phone number is required.'],
      trim: true,
      match: [PHONE_REGEX, 'Please provide a valid phone number (10 to 15 digits).'],
    },
    email: {
      type: String,
      required: [true, 'Organization official email is required.'],
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address.'],
    },
    officeAddress: {
      type: String,
      required: [true, 'Official registered office address is required.'],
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
    serviceAreas: {
      type: [String],
      default: [],
      // Neighborhoods or districts where the NGO regularly distributes meals
    },
    operationalRadius: {
      type: Number,
      default: 15, // Radius in kilometers for discovering surplus food
      min: [1, 'Operational radius must be at least 1 km.'],
      max: [100, 'Operational radius cannot exceed 100 km.'],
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
    verificationDocumentURLs: {
      type: [String],
      default: [], // Additional supporting documents (PAN, Bylaws, 12A certificate)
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
      default: null, // Admin user ID who reviewed and verified this NGO
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    totalMealsDistributed: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// 2dsphere index for location-based distance queries
ngoSchema.index({ geoCoordinates: '2dsphere' });

// Compound index for admin verification workflow
ngoSchema.index({ verificationStatus: 1, createdAt: -1 });

const NGO = mongoose.model('NGO', ngoSchema);

module.exports = NGO;
