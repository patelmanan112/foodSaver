const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Standard regex for email format validation
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Standard international / Indian 10-15 digit phone regex
const PHONE_REGEX = /^\+?[0-9]{10,15}$/;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'User name is required.'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long.'],
      maxlength: [100, 'Name cannot exceed 100 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address.'],
      index: true,
    },
    phone: {
      type: String,
      required: [true, 'Contact phone number is required.'],
      trim: true,
      match: [PHONE_REGEX, 'Please provide a valid phone number (10 to 15 digits).'],
    },
    password: {
      type: String,
      required: [true, 'Password is required.'],
      minlength: [6, 'Password must be at least 6 characters long.'],
      select: false, // Excludes password from normal queries by default
    },
    role: {
      type: String,
      enum: {
        values: ['restaurant', 'ngo', 'admin'],
        message: '{VALUE} is not a valid user role.',
      },
      required: [true, 'User role is required.'],
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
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
    profileImage: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: function (doc, ret) {
        // Strip sensitive and internal fields on JSON serialization
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound index for administrative filtering queries (e.g. pending NGOs or unverified restaurants)
userSchema.index({ role: 1, verificationStatus: 1 });

/**
 * Pre-save Hook: Securely hash password using bcryptjs with 12 salt rounds.
 * Only triggers if password field was modified or created new.
 */
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

/**
 * Instance Method: Compare candidate plain-text password with stored bcrypt hash
 *
 * @param {string} candidatePassword - Plain text password provided during login
 * @returns {Promise<boolean>} True if match, false otherwise
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) {
    throw new Error('Password field not selected in database query. Use .select("+password") for authentication.');
  }
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Instance Method: Return a clean, safe plain JavaScript object without sensitive fields
 *
 * @returns {Object} Safe user representation
 */
userSchema.methods.toSafeObject = function () {
  const userObj = this.toObject();
  delete userObj.password;
  delete userObj.__v;
  return userObj;
};

const User = mongoose.model('User', userSchema);

module.exports = User;
