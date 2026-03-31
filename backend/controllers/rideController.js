const Ride = require('../models/Ride');
const User = require('../models/User');

// ─── Fare calculation constants ──────────────────────────────────────────────
const FARE_CONFIG = {
  Economy: { baseFare: 40, perKmRate: 12, perMinRate: 1.5 },
  Executive: { baseFare: 60, perKmRate: 18, perMinRate: 2.0 },
  'Luxury SUV': { baseFare: 100, perKmRate: 28, perMinRate: 3.0 },
};

/**
 * Calculate estimated fare based on distance and tier
 * @param {number} distanceMeters - Distance in meters
 * @param {string} tier - Vehicle tier
 * @returns {number} Estimated fare in INR
 */
function calculateEstimatedFare(distanceMeters, tier) {
  const config = FARE_CONFIG[tier] || FARE_CONFIG.Economy;
  const distanceKm = distanceMeters / 1000;
  // Assume average speed of 25 km/h for duration estimation
  const estimatedMinutes = (distanceKm / 25) * 60;

  const fare = config.baseFare + (config.perKmRate * distanceKm) + (config.perMinRate * estimatedMinutes);
  return Math.ceil(fare);
}

/**
 * Calculate distance between two GeoJSON points using Haversine formula
 * @param {Array} coord1 - [longitude, latitude]
 * @param {Array} coord2 - [longitude, latitude]
 * @returns {number} Distance in meters
 */
function calculateDistance(coord1, coord2) {
  const R = 6371000; // Earth's radius in meters
  const lat1 = coord1[1] * Math.PI / 180;
  const lat2 = coord2[1] * Math.PI / 180;
  const deltaLat = (coord2[1] - coord1[1]) * Math.PI / 180;
  const deltaLng = (coord2[0] - coord1[0]) * Math.PI / 180;

  const a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
            Math.cos(lat1) * Math.cos(lat2) *
            Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

// ─── POST /api/rides — Request a new ride ────────────────────────────────────
exports.requestRide = async (req, res) => {
  try {
    const { pickup, dropoff, tier, pickup_address, dropoff_address } = req.body;
    const passengerId = req.user._id;

    // Validate required fields
    if (!pickup || !pickup.coordinates || pickup.coordinates.length !== 2) {
      return res.status(400).json({
        success: false,
        message: 'Valid pickup location with coordinates [longitude, latitude] is required',
      });
    }

    if (!dropoff || !dropoff.coordinates || dropoff.coordinates.length !== 2) {
      return res.status(400).json({
        success: false,
        message: 'Valid dropoff location with coordinates [longitude, latitude] is required',
      });
    }

    if (!tier || !['Economy', 'Executive', 'Luxury SUV'].includes(tier)) {
      return res.status(400).json({
        success: false,
        message: 'Valid tier (Economy, Executive, or Luxury SUV) is required',
      });
    }

    // Check if user already has an active ride
    const existingActiveRide = await Ride.findOne({
      passenger: passengerId,
      status: { $nin: ['completed', 'cancelled'] },
    });

    if (existingActiveRide) {
      return res.status(409).json({
        success: false,
        message: 'You already have an active ride. Please complete or cancel it first.',
        activeRide: existingActiveRide._id,
      });
    }

    // Calculate distance and estimated fare
    const distanceMeters = calculateDistance(pickup.coordinates, dropoff.coordinates);
    const estimatedFare = calculateEstimatedFare(distanceMeters, tier);
    const estimatedDurationMins = Math.ceil((distanceMeters / 1000 / 25) * 60);

    // Create the ride
    const ride = await Ride.create({
      passenger: passengerId,
      pickup_location: {
        type: 'Point',
        coordinates: pickup.coordinates,
      },
      dropoff_location: {
        type: 'Point',
        coordinates: dropoff.coordinates,
      },
      pickup_address: pickup_address || '',
      dropoff_address: dropoff_address || '',
      tier,
      distance_meters: Math.round(distanceMeters),
      estimated_duration_mins: estimatedDurationMins,
      estimated_fare: estimatedFare,
      status: 'pending',
    });

    // Update user's active_ride reference
    await User.findByIdAndUpdate(passengerId, { active_ride: ride._id });

    // Emit socket event for nearby drivers
    const io = req.app.get('io');
    if (io) {
      io.emit('ride:new-request', {
        rideId: ride._id,
        pickup: ride.pickup_location,
        tier: ride.tier,
        estimatedFare: ride.estimated_fare,
      });
    }

    res.status(201).json({
      success: true,
      message: 'Ride requested successfully',
      ride: {
        _id: ride._id,
        pickup_location: ride.pickup_location,
        dropoff_location: ride.dropoff_location,
        pickup_address: ride.pickup_address,
        dropoff_address: ride.dropoff_address,
        tier: ride.tier,
        distance_meters: ride.distance_meters,
        estimated_duration_mins: ride.estimated_duration_mins,
        estimated_fare: ride.estimated_fare,
        status: ride.status,
        createdAt: ride.createdAt,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/rides/active — Fetch current active ride ───────────────────────
exports.getActiveRide = async (req, res) => {
  try {
    const passengerId = req.user._id;

    const activeRide = await Ride.findOne({
      passenger: passengerId,
      status: { $nin: ['completed', 'cancelled'] },
    })
      .populate('driver', 'name profilePhoto phone driver_profile')
      .sort({ createdAt: -1 });

    if (!activeRide) {
      return res.status(404).json({
        success: false,
        message: 'No active ride found',
      });
    }

    res.status(200).json({
      success: true,
      ride: activeRide,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PATCH /api/rides/:id/cancel — Cancel a ride ─────────────────────────────
exports.cancelRide = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const userId = req.user._id;

    const ride = await Ride.findById(id);

    if (!ride) {
      return res.status(404).json({
        success: false,
        message: 'Ride not found',
      });
    }

    // Verify the user is the passenger of this ride
    if (ride.passenger.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this ride',
      });
    }

    // Check if ride can be cancelled (only pending or accepted)
    if (!['pending', 'accepted'].includes(ride.status)) {
      return res.status(400).json({
        success: false,
        message: `Ride cannot be cancelled when status is '${ride.status}'`,
      });
    }

    // Update ride status
    ride.status = 'cancelled';
    ride.cancelled_at = new Date();
    ride.cancelled_by = userId;
    ride.cancellation_reason = reason || 'Cancelled by passenger';
    await ride.save();

    // Clear user's active_ride reference
    await User.findByIdAndUpdate(userId, { active_ride: null });

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(`ride:${ride._id}`).emit('ride:status-change', {
        rideId: ride._id,
        status: 'cancelled',
        cancelledBy: 'passenger',
      });

      // Notify driver if assigned
      if (ride.driver) {
        io.to(`driver:${ride.driver}`).emit('ride:cancelled', {
          rideId: ride._id,
          reason: ride.cancellation_reason,
        });
      }
    }

    res.status(200).json({
      success: true,
      message: 'Ride cancelled successfully',
      ride: {
        _id: ride._id,
        status: ride.status,
        cancelled_at: ride.cancelled_at,
        cancellation_reason: ride.cancellation_reason,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/rides/history — Paginated ride history ─────────────────────────
exports.getRideHistory = async (req, res) => {
  try {
    const passengerId = req.user._id;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const [rides, total] = await Promise.all([
      Ride.find({
        passenger: passengerId,
        status: { $in: ['completed', 'cancelled'] },
      })
        .populate('driver', 'name profilePhoto driver_profile.average_rating driver_profile.vehicle')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Ride.countDocuments({
        passenger: passengerId,
        status: { $in: ['completed', 'cancelled'] },
      }),
    ]);

    res.status(200).json({
      success: true,
      rides,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/rides/:id — Get single ride details ────────────────────────────
exports.getRideById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const ride = await Ride.findById(id)
      .populate('passenger', 'name profilePhoto phone')
      .populate('driver', 'name profilePhoto phone driver_profile');

    if (!ride) {
      return res.status(404).json({
        success: false,
        message: 'Ride not found',
      });
    }

    // Verify the user is either the passenger or driver of this ride
    const isPassenger = ride.passenger._id.toString() === userId.toString();
    const isDriver = ride.driver && ride.driver._id.toString() === userId.toString();

    if (!isPassenger && !isDriver) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this ride',
      });
    }

    res.status(200).json({
      success: true,
      ride,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/rides/estimate — Get fare estimate without booking ─────────────
exports.getFareEstimate = async (req, res) => {
  try {
    const { pickup_lng, pickup_lat, dropoff_lng, dropoff_lat } = req.query;

    if (!pickup_lng || !pickup_lat || !dropoff_lng || !dropoff_lat) {
      return res.status(400).json({
        success: false,
        message: 'All coordinates (pickup_lng, pickup_lat, dropoff_lng, dropoff_lat) are required',
      });
    }

    const pickupCoords = [parseFloat(pickup_lng), parseFloat(pickup_lat)];
    const dropoffCoords = [parseFloat(dropoff_lng), parseFloat(dropoff_lat)];

    const distanceMeters = calculateDistance(pickupCoords, dropoffCoords);
    const distanceKm = distanceMeters / 1000;
    const estimatedDurationMins = Math.ceil((distanceKm / 25) * 60);

    const estimates = {
      Economy: {
        tier: 'Economy',
        fare: calculateEstimatedFare(distanceMeters, 'Economy'),
        eta_minutes: 3 + Math.floor(Math.random() * 3), // 3-5 mins pickup ETA
      },
      Executive: {
        tier: 'Executive',
        fare: calculateEstimatedFare(distanceMeters, 'Executive'),
        eta_minutes: 4 + Math.floor(Math.random() * 4), // 4-7 mins pickup ETA
      },
      'Luxury SUV': {
        tier: 'Luxury SUV',
        fare: calculateEstimatedFare(distanceMeters, 'Luxury SUV'),
        eta_minutes: 6 + Math.floor(Math.random() * 5), // 6-10 mins pickup ETA
      },
    };

    res.status(200).json({
      success: true,
      distance_km: parseFloat(distanceKm.toFixed(1)),
      estimated_duration_mins: estimatedDurationMins,
      estimates: Object.values(estimates),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
