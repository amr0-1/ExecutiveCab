const mongoose = require('mongoose');

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number] },
  },
  { _id: false }
);

const rideSchema = new mongoose.Schema(
  {
    // ─── Relations ───────────────────────────────────────────────────
    passenger: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Passenger is required'],
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    // ─── Route ───────────────────────────────────────────────────────
    pickup_location: {
      type: pointSchema,
      required: [true, 'Pickup location is required'],
    },
    dropoff_location: {
      type: pointSchema,
      required: [true, 'Dropoff location is required'],
    },
    pickup_address: {
      type: String,
      trim: true,
    },
    dropoff_address: {
      type: String,
      trim: true,
    },

    // ─── Metrics ─────────────────────────────────────────────────────
    distance_meters: {
      type: Number,
      default: null,
    },
    estimated_duration_mins: {
      type: Number,
      default: null,
    },

    // ─── Vehicle Tier ────────────────────────────────────────────────
    tier: {
      type: String,
      enum: ['Economy', 'Executive', 'Luxury SUV'],
      required: [true, 'Vehicle tier is required'],
    },

    // ─── Fares ───────────────────────────────────────────────────────
    estimated_fare: {
      type: Number,
      default: null,
    },
    final_fare: {
      type: Number,
      default: null,
    },

    // ─── Route Geometry (Mapbox Directions API LineString) ────────────
    route_geometry: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    // ─── Status ──────────────────────────────────────────────────────
    status: {
      type: String,
      enum: [
        'pending',
        'accepted',
        'en_route_to_pickup',
        'arrived',
        'in_progress',
        'completed',
        'cancelled',
      ],
      default: 'pending',
    },

    // ─── Cancellation tracking ──────────────────────────────────────
    cancelled_at: {
      type: Date,
      default: null,
    },
    cancelled_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    cancellation_reason: {
      type: String,
      trim: true,
      default: null,
    },

    // ─── Share ETA — public tracking token ───────────────────────────
    tracking_token: {
      type: String,
      default: null,
      index: true,
    },
  },
  { timestamps: true }
);

rideSchema.index({ pickup_location: '2dsphere' });
rideSchema.index({ dropoff_location: '2dsphere' });

module.exports = mongoose.model('Ride', rideSchema);
