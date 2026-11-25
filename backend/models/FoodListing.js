const mongoose = require('mongoose');

const foodListingSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: [true, 'Restaurant reference is required.'],
      index: true,
    },
    foodName: {
      type: String,
      required: [true, 'Food item name is required.'],
      trim: true,
      minlength: [2, 'Food name must be at least 2 characters long.'],
      maxlength: [120, 'Food name cannot exceed 120 characters.'],
    },
    description: {
      type: String,
      required: [true, 'Food description and contents are required.'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters.'],
    },
    foodCategory: {
      type: String,
      enum: {
        values: ['veg', 'non_veg', 'vegan', 'other'],
        message: '{VALUE} is not an accepted food category.',
      },
      required: [true, 'Food category (veg, non_veg, vegan, other) is required.'],
      index: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Food quantity is required.'],
      min: [1, 'Quantity must be at least 1 unit.'],
    },
    quantityUnit: {
      type: String,
      enum: {
        values: ['kg', 'meals'],
        message: '{VALUE} is not a valid unit. Use "kg" or "meals".',
      },
      default: 'meals',
    },
    imageURL: {
      type: String,
      default: '',
      trim: true,
    },
    preparationTime: {
      type: Date,
      required: [true, 'Food preparation timestamp is required for safety assessment.'],
      validate: {
        validator: function (val) {
          // Food cannot be prepared in the distant future
          return val <= new Date(Date.now() + 15 * 60 * 1000); // Allow max 15 min clock drift
        },
        message: 'Preparation time cannot be set in the future.',
      },
    },
    pickupStartTime: {
      type: Date,
      required: [true, 'Pickup start time is required.'],
    },
    pickupDeadline: {
      type: Date,
      required: [true, 'Strict pickup deadline is required to prevent spoiled food consumption.'],
      validate: {
        validator: function (val) {
          // Deadline must be later than preparation time and pickup start time
          if (this.preparationTime && val <= this.preparationTime) {
            return false;
          }
          if (this.pickupStartTime && val <= this.pickupStartTime) {
            return false;
          }
          return true;
        },
        message: 'Pickup deadline must be later than preparation time and pickup start time.',
      },
    },
    storageCondition: {
      type: String,
      enum: {
        values: ['refrigerated', 'room_temp', 'hot_box'],
        message: '{VALUE} is not an allowed storage condition.',
      },
      required: [true, 'Storage condition (refrigerated, room_temp, hot_box) is required for food safety.'],
    },
    allergens: {
      type: [String],
      default: [], // e.g. ['peanuts', 'gluten', 'dairy', 'soy']
    },
    packagingDetails: {
      type: String,
      default: 'Standard container',
      trim: true,
      maxlength: [200, 'Packaging details cannot exceed 200 characters.'],
    },
    foodSafetyNotes: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'Food safety notes cannot exceed 500 characters.'],
    },
    status: {
      type: String,
      enum: {
        values: ['available', 'reserved', 'completed', 'expired'],
        message: '{VALUE} is not a valid listing status.',
      },
      default: 'available',
      index: true,
    },
    // Claim tracking fields for NGO food distribution workflow
    claimedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NGO',
      default: null,
      index: true,
    },
    claimedAt: {
      type: Date,
      default: null,
    },
    claimNotes: {
      type: String,
      default: '',
      trim: true,
      maxlength: [300, 'Claim notes cannot exceed 300 characters.'],
    },
    // Secure pickup handshake verification fields (Phase 8)
    pickupCode: {
      type: String,
      default: null,
      index: true,
      trim: true,
    },
    pickupQrPayload: {
      type: String,
      default: '',
      trim: true,
    },
    pickedUpAt: {
      type: Date,
      default: null,
    },
    // GeoJSON point mirrored from Restaurant for instant distance sorting without deep population
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: [true, 'Location coordinates [longitude, latitude] are required for geospatial discovery.'],
      },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound indexes for active food queries and pickup urgency
foodListingSchema.index({ status: 1, pickupDeadline: 1 });
foodListingSchema.index({ restaurantId: 1, status: 1 });
foodListingSchema.index({ foodCategory: 1, status: 1 });
foodListingSchema.index({ claimedBy: 1, status: 1 });

// 2dsphere index for finding nearby available food
foodListingSchema.index({ location: '2dsphere' });

/**
 * Pre-save Hook: Ensure expired food cannot be marked available or reserved
 */
foodListingSchema.pre('save', function (next) {
  const now = new Date();
  if (this.pickupDeadline && this.pickupDeadline < now && this.status === 'available') {
    this.status = 'expired';
  }
  next();
});

/**
 * Instance Method: Verify if the food listing is currently safe and valid for reservation
 *
 * @returns {boolean}
 */
foodListingSchema.methods.isClaimable = function () {
  const now = new Date();
  return this.status === 'available' && this.pickupDeadline > now;
};

const FoodListing = mongoose.model('FoodListing', foodListingSchema);

module.exports = FoodListing;
