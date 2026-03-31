const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    // ─── Relations ───────────────────────────────────────────────────
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    ride: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ride',
      default: null,
    },

    // ─── Transaction Details ─────────────────────────────────────────
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0, 'Amount cannot be negative'],
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
    },
    type: {
      type: String,
      enum: ['ride_payment', 'refund', 'wallet_topup', 'wallet_withdrawal', 'driver_payout'],
      required: [true, 'Transaction type is required'],
    },

    // ─── Status ──────────────────────────────────────────────────────
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed', 'refunded'],
      default: 'pending',
    },

    // ─── Payment Method ──────────────────────────────────────────────
    payment_method: {
      type: String,
      enum: ['card', 'upi', 'wallet', 'cash', 'net_banking'],
      required: [true, 'Payment method is required'],
    },
    payment_details: {
      card_last_four: { type: String, default: null },
      card_type: { type: String, default: null },
      upi_id: { type: String, default: null },
      bank_name: { type: String, default: null },
    },

    // ─── Gateway Details ─────────────────────────────────────────────
    gateway_transaction_id: {
      type: String,
      default: null,
    },
    gateway_response: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    // ─── Metadata ────────────────────────────────────────────────────
    description: {
      type: String,
      trim: true,
      maxlength: [200, 'Description cannot exceed 200 characters'],
      default: '',
    },
    processed_at: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Index for efficient user transaction queries
transactionSchema.index({ user: 1, createdAt: -1 });
transactionSchema.index({ ride: 1 });
transactionSchema.index({ status: 1 });

module.exports = mongoose.model('Transaction', transactionSchema);
