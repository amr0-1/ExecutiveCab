const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    // ─── Relations ───────────────────────────────────────────────────
    ride: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ride',
      required: [true, 'Ride reference is required'],
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Sender is required'],
    },

    // ─── Content ─────────────────────────────────────────────────────
    text: {
      type: String,
      required: [true, 'Message text is required'],
      trim: true,
      maxlength: [1000, 'Message cannot exceed 1000 characters'],
    },
  },
  { timestamps: true }
);

// Efficient lookup of messages within a ride, sorted chronologically
messageSchema.index({ ride: 1, createdAt: 1 });

module.exports = mongoose.model('Message', messageSchema);
