const mongoose = require('mongoose');

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number] },
  },
  { _id: false }
);

const driverSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    phone: {
      type: String,
      trim: true,
    },
    profile_picture_url: {
      type: String,
      default: null,
    },

    // ─── Vehicle Details ─────────────────────────────────────────────
    vehicle: {
      make: { type: String, trim: true },
      model: { type: String, trim: true },
      license_plate: { type: String, trim: true },
      color: { type: String, trim: true },
      tier: {
        type: String,
        enum: ['Economy', 'Executive', 'Luxury SUV'],
        default: 'Economy',
      },
    },

    // ─── State ───────────────────────────────────────────────────────
    is_online: {
      type: Boolean,
      default: false,
    },
    is_available: {
      type: Boolean,
      default: false,
    },
    current_location: {
      type: pointSchema,
      default: null,
    },

    // ─── Rating ──────────────────────────────────────────────────────
    average_rating: {
      type: Number,
      default: 5.0,
      min: 0,
      max: 5,
    },
    total_trips: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

driverSchema.index({ current_location: '2dsphere' });

module.exports = mongoose.model('Driver', driverSchema);
