const mongoose = require('mongoose');

const moderationLogSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Admin user reference is required.'],
      index: true,
    },
    adminName: {
      type: String,
      required: true,
      trim: true,
    },
    targetType: {
      type: String,
      enum: {
        values: ['restaurant', 'ngo', 'user', 'listing'],
        message: '{VALUE} is not a valid target type.',
      },
      required: [true, 'Target resource type is required.'],
      index: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, 'Target resource ID is required.'],
      index: true,
    },
    targetName: {
      type: String,
      required: true,
      trim: true,
    },
    action: {
      type: String,
      enum: {
        values: [
          'approve_restaurant',
          'reject_restaurant',
          'approve_ngo',
          'reject_ngo',
          'deactivate_user',
          'activate_user',
        ],
        message: '{VALUE} is not a valid moderation action.',
      },
      required: [true, 'Moderation action is required.'],
      index: true,
    },
    reason: {
      type: String,
      default: '',
      trim: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for querying recent actions
moderationLogSchema.index({ createdAt: -1, action: 1 });

const ModerationLog = mongoose.model('ModerationLog', moderationLogSchema);

module.exports = ModerationLog;
