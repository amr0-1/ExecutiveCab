const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema(
  {
    // ─── Relations ───────────────────────────────────────────────────
    ride: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ride',
      required: [true, 'Ride reference is required'],
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reviewer is required'],
    },
    reviewee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reviewee is required'],
    },

    // ─── Rating Details ──────────────────────────────────────────────
    score: {
      type: Number,
      required: [true, 'Score is required'],
      min: [1, 'Score must be at least 1'],
      max: [5, 'Score cannot exceed 5'],
    },
    comment: {
      type: String,
      trim: true,
      maxlength: [500, 'Comment cannot exceed 500 characters'],
      default: '',
    },

    // ─── Metadata ────────────────────────────────────────────────────
    rating_type: {
      type: String,
      enum: ['passenger_to_driver', 'driver_to_passenger'],
      required: [true, 'Rating type is required'],
    },
  },
  { timestamps: true }
);

// Compound index to prevent duplicate ratings for the same ride/reviewer combination
ratingSchema.index({ ride: 1, reviewer: 1 }, { unique: true });

// Index for efficient lookup of ratings by reviewee
ratingSchema.index({ reviewee: 1 });

module.exports = mongoose.model('Rating', ratingSchema);
