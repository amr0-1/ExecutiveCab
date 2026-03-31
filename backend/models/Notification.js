const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    // ─── Recipient ───────────────────────────────────────────────────
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },

    // ─── Notification Details ────────────────────────────────────────
    type: {
      type: String,
      enum: [
        'ride_request',
        'ride_accepted',
        'driver_arrived',
        'ride_started',
        'ride_completed',
        'ride_cancelled',
        'payment_received',
        'payment_failed',
        'driver_approved',
        'driver_rejected',
        'document_reupload',
        'promo_offer',
        'system_alert',
      ],
      required: [true, 'Notification type is required'],
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      maxlength: [500, 'Message cannot exceed 500 characters'],
    },

    // ─── Status ──────────────────────────────────────────────────────
    read: {
      type: Boolean,
      default: false,
    },
    read_at: {
      type: Date,
      default: null,
    },

    // ─── Related Entity (optional) ───────────────────────────────────
    related_ride: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ride',
      default: null,
    },
    related_transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
      default: null,
    },

    // ─── Metadata ────────────────────────────────────────────────────
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

// Index for efficient user notification queries
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, read: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
