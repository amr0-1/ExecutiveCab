const crypto = require('crypto');
const Ride = require('../models/Ride');
const User = require('../models/User');
const Rating = require('../models/Rating');
const { startRideTimeout, clearRideTimeout } = require('../utils/rideTimeoutEngine');

// ─── Fare calculation constants ──────────────────────────────────────────────
const FARE_CONFIG = {
  Economy: { baseFare: 40, perKmRate: 12, perMinRate: 1.5 },
  Executive: { baseFare: 60, perKmRate: 18, perMinRate: 2.0 },
  'Luxury SUV': { baseFare: 100, perKmRate: 28, perMinRate: 3.0 },
};

/**
 * Calculate estimated fare based on distance, duration, and tier
 * @param {number} distanceMeters - Distance in meters (from Directions API or Haversine)
 * @param {number} durationSeconds - Duration in seconds (from Directions API or estimated)
 * @param {string} tier - Vehicle tier
 * @returns {number} Estimated fare in INR
 */
function calculateEstimatedFare(distanceMeters, durationSeconds, tier) {
  const config = FARE_CONFIG[tier] || FARE_CONFIG.Economy;
  const distanceKm = distanceMeters / 1000;
  const durationMins = durationSeconds / 60;

  const fare = config.baseFare + (config.perKmRate * distanceKm) + (config.perMinRate * durationMins);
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

/**
 * Fetch real road distance and duration from Mapbox Directions API.
 * Falls back to Haversine-based estimation on failure.
 *
 * @param {Array} pickupCoords  - [longitude, latitude]
 * @param {Array} dropoffCoords - [longitude, latitude]
 * @returns {Promise<{ distanceMeters: number, durationSeconds: number, routeGeometry: object|null }>}
 */
async function fetchDirectionsDistance(pickupCoords, dropoffCoords) {
  const token = process.env.MAPBOX_ACCESS_TOKEN;

  // If no token available, fall back to Haversine
  if (!token) {
    const distanceMeters = calculateDistance(pickupCoords, dropoffCoords);
    const estimatedSpeed = 25; // km/h assumed average city speed
    const durationSeconds = (distanceMeters / 1000 / estimatedSpeed) * 3600;
    return { distanceMeters, durationSeconds: Math.round(durationSeconds), routeGeometry: null };
  }

  try {
    const url = `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${pickupCoords[0]},${pickupCoords[1]};${dropoffCoords[0]},${dropoffCoords[1]}?access_token=${token}&geometries=geojson&overview=full`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.routes && data.routes.length > 0) {
      const route = data.routes[0];
      return {
        distanceMeters: Math.round(route.distance),       // meters
        durationSeconds: Math.round(route.duration),       // seconds
        routeGeometry: route.geometry || null,              // GeoJSON LineString
      };
    }

    // API returned no routes — fall back
    throw new Error('No routes returned');
  } catch (err) {
    console.warn('[rideController] Directions API fallback to Haversine:', err.message);
    const distanceMeters = calculateDistance(pickupCoords, dropoffCoords);
    const estimatedSpeed = 25;
    const durationSeconds = (distanceMeters / 1000 / estimatedSpeed) * 3600;
    return { distanceMeters, durationSeconds: Math.round(durationSeconds), routeGeometry: null };
  }
}

// ─── Find nearest available drivers (Matching Engine) ─────────────────────────
/**
 * Query online, available, approved drivers within a radius of the pickup point.
 * Uses MongoDB $near with the 2dsphere index on current_location.
 *
 * @param {Array} pickupCoords - [longitude, latitude]
 * @param {number} radiusKm - Search radius in km (default 50000 for dev)
 * @param {number} limit - Max candidates to return (default 10)
 * @returns {Promise<Array>} Array of driver user documents
 */
async function findNearestDrivers(pickupCoords, radiusKm = 50000, limit = 10) {
  const query = {
    role: 'driver',
    'driver_profile.is_online': true,
    'driver_profile.is_available': true,
    'driver_profile.account_status': 'approved',
    current_location: {
      $near: {
        $geometry: { type: 'Point', coordinates: pickupCoords },
        $maxDistance: radiusKm * 1000, // metres
      },
    },
  };

  return User.find(query)
    .select('_id name driver_profile current_location')
    .limit(limit);
}

// ─── POST /api/rides — Request a new ride ────────────────────────────────────
exports.requestRide = async (req, res) => {
  try {
    const { pickup, dropoff, pickup_address, dropoff_address } = req.body;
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

    // Calculate distance and estimated fare via Mapbox Directions API
    const directions = await fetchDirectionsDistance(pickup.coordinates, dropoff.coordinates);
    const tier = 'Economy';
    const estimatedFare = calculateEstimatedFare(directions.distanceMeters, directions.durationSeconds, tier);
    const estimatedDurationMins = Math.ceil(directions.durationSeconds / 60);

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
      distance_meters: directions.distanceMeters,
      estimated_duration_mins: estimatedDurationMins,
      estimated_fare: estimatedFare,
      route_geometry: directions.routeGeometry,
      status: 'pending',
    });

    // Update user's active_ride reference
    await User.findByIdAndUpdate(passengerId, { active_ride: ride._id });

    // ── Start Ghost Ride Timeout Engine ─────────────────────────────────
    const io = req.app.get('io');
    if (io) {
      startRideTimeout(ride._id.toString(), io);
    }

    // ── Nearest-driver matching ─────────────────────────────────────────
    if (io) {
      let nearbyDrivers = [];
      try {
        nearbyDrivers = await findNearestDrivers(pickup.coordinates, 50000, 10);
        console.log(`[rideController] $near query at [${pickup.coordinates}] → Found ${nearbyDrivers.length} drivers`);
        nearbyDrivers.forEach((d, i) => {
          const loc = d.current_location?.coordinates || [0, 0];
          console.log(`  [${i}] ${d.name} (${d._id}) @ [${loc}] | online=${d.driver_profile?.is_online} avail=${d.driver_profile?.is_available} status=${d.driver_profile?.account_status}`);
        });
      } catch (geoErr) {
        console.warn('[rideController] Geo query failed:', geoErr.message);
      }

      // ── Populate passenger info for driver portal hydration ─────────────
      const populatedRide = await Ride.findById(ride._id)
        .populate('passenger', 'name phone profilePhoto')
        .lean();

      const passenger = populatedRide?.passenger || {};

      const ridePayload = {
        rideId: ride._id.toString(),
        pickup: ride.pickup_location,
        pickup_address: ride.pickup_address || 'Pickup Location',
        dropoff_address: ride.dropoff_address || 'Destination',
        dropoff: ride.dropoff_location,
        estimatedFare: ride.estimated_fare,
        distance_meters: ride.distance_meters,
        estimated_duration_mins: ride.estimated_duration_mins,
        tier: ride.tier,
        passenger: {
          _id: passenger?._id || null,
          name: passenger?.name || 'Guest',
          phone: passenger?.phone || '',
          profilePhoto: passenger?.profilePhoto || null,
        },
      };

      if (nearbyDrivers.length > 0) {
        const notifiedDriverIds = new Set();
        nearbyDrivers.forEach((driver) => {
          const driverId = driver._id.toString();
          if (notifiedDriverIds.has(driverId)) return;
          notifiedDriverIds.add(driverId);
          io.to(`driver:${driverId}`).emit('ride:new-request', ridePayload);
        });
        console.log(`[rideController] Ride ${ride._id} sent to ${notifiedDriverIds.size} nearby drivers`);
      } else {
        console.log(`[rideController] Ride ${ride._id} pending: no approved drivers online found`);
      }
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
// RBAC: Only the passenger or the automated timeout system can cancel rides.
// Admins are explicitly FORBIDDEN from manually cancelling rides.
exports.cancelRide = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const userId = req.user._id;
    const userRole = req.user.role;

    // ── Admin RBAC: Admins cannot manually cancel rides ──────────────────
    if (userRole === 'admin' || userRole === 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Administrators are not permitted to manually cancel rides. Only passengers, drivers, or the automated timeout system may cancel rides.',
        code: 'ADMIN_CANCEL_FORBIDDEN',
      });
    }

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

    // Clear Ghost Ride timeout timer
    clearRideTimeout(id);

    // Clear user's active_ride reference
    await User.findByIdAndUpdate(userId, { active_ride: null });

    // If a driver was assigned, reset their availability
    if (ride.driver) {
      await User.findByIdAndUpdate(ride.driver, {
        $set: {
          'driver_profile.is_available': true,
          active_ride: null,
        },
      });
    }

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
    const userId = req.user._id;
    const role = req.user.role;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const query = { status: { $in: ['completed', 'cancelled'] } };
    if (role === 'driver') {
      query.driver = userId;
    } else {
      query.passenger = userId;
    }

    const [rides, total] = await Promise.all([
      Ride.find(query)
        .populate('driver', 'name profilePhoto driver_profile.average_rating driver_profile.vehicle')
        .populate('passenger', 'name profilePhoto')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Ride.countDocuments(query),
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

    // Use Mapbox Directions API for real road distance/duration
    const directions = await fetchDirectionsDistance(pickupCoords, dropoffCoords);
    const distanceKm = directions.distanceMeters / 1000;
    const estimatedDurationMins = Math.ceil(directions.durationSeconds / 60);

    const estimates = {
      Economy: {
        tier: 'Economy',
        fare: calculateEstimatedFare(directions.distanceMeters, directions.durationSeconds, 'Economy'),
        eta_minutes: 3 + Math.floor(Math.random() * 3), // 3-5 mins pickup ETA
      },
      Executive: {
        tier: 'Executive',
        fare: calculateEstimatedFare(directions.distanceMeters, directions.durationSeconds, 'Executive'),
        eta_minutes: 4 + Math.floor(Math.random() * 4), // 4-7 mins pickup ETA
      },
      'Luxury SUV': {
        tier: 'Luxury SUV',
        fare: calculateEstimatedFare(directions.distanceMeters, directions.durationSeconds, 'Luxury SUV'),
        eta_minutes: 6 + Math.floor(Math.random() * 5), // 6-10 mins pickup ETA
      },
    };

    res.status(200).json({
      success: true,
      distance_km: parseFloat(distanceKm.toFixed(1)),
      estimated_duration_mins: estimatedDurationMins,
      route_geometry: directions.routeGeometry,
      estimates: Object.values(estimates),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── POST /api/rides/:id/rate — Submit a rating for a completed ride ─────────
exports.submitRating = async (req, res) => {
  try {
    const { id } = req.params;
    const { score, comment } = req.body;
    const userId = req.user._id;

    if (!score || score < 1 || score > 5) {
      return res.status(400).json({
        success: false,
        message: 'Score is required and must be between 1 and 5',
      });
    }

    const ride = await Ride.findById(id);
    if (!ride) {
      return res.status(404).json({ success: false, message: 'Ride not found' });
    }

    if (ride.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Can only rate completed rides',
      });
    }

    const isPassenger = ride.passenger.toString() === userId.toString();
    const isDriver = ride.driver && ride.driver.toString() === userId.toString();

    if (!isPassenger && !isDriver) {
      return res.status(403).json({
        success: false,
        message: 'You are not a participant of this ride',
      });
    }

    // Determine rating type and reviewee
    const rating_type = isPassenger ? 'passenger_to_driver' : 'driver_to_passenger';
    const reviewee = isPassenger ? ride.driver : ride.passenger;

    // Check for duplicate
    const existing = await Rating.findOne({ ride: id, reviewer: userId });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You have already rated this ride',
      });
    }

    // Create rating
    const rating = await Rating.create({
      ride: id,
      reviewer: userId,
      reviewee,
      score,
      comment: comment || '',
      rating_type,
    });

    // Recalculate reviewee's average rating if it's a passenger→driver rating
    if (rating_type === 'passenger_to_driver') {
      const [aggResult] = await Rating.aggregate([
        { $match: { reviewee: reviewee, rating_type: 'passenger_to_driver' } },
        { $group: { _id: null, avg: { $avg: '$score' } } },
      ]);

      if (aggResult) {
        await User.findByIdAndUpdate(reviewee, {
          $set: { 'driver_profile.average_rating': parseFloat(aggResult.avg.toFixed(2)) },
        });
      }
    }

    res.status(201).json({
      success: true,
      message: 'Rating submitted successfully',
      rating: {
        _id: rating._id,
        score: rating.score,
        comment: rating.comment,
        rating_type: rating.rating_type,
      },
    });
  } catch (error) {
    // Handle duplicate key error (compound index)
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'You have already rated this ride',
      });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── POST /api/rides/:id/share — Generate a public tracking link ─────────────
exports.generateTrackingToken = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const ride = await Ride.findById(id);
    if (!ride) {
      return res.status(404).json({ success: false, message: 'Ride not found' });
    }

    // Only the passenger can share ETA
    if (ride.passenger.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the passenger can share ride tracking',
      });
    }

    // Generate or return existing token
    if (!ride.tracking_token) {
      const secret = process.env.JWT_SECRET || 'executive-ride-secret';
      ride.tracking_token = crypto
        .createHash('sha256')
        .update(`${ride._id}-${secret}-${Date.now()}`)
        .digest('hex')
        .substring(0, 32); // 32-char token
      await ride.save();
    }

    res.status(200).json({
      success: true,
      tracking_token: ride.tracking_token,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/rides/track/:token — Public ride tracking (NO AUTH) ────────────
exports.getPublicTracking = async (req, res) => {
  try {
    const { token } = req.params;

    const ride = await Ride.findOne({ tracking_token: token })
      .populate('driver', 'name current_location driver_profile.vehicle')
      .select('dropoff_location dropoff_address status estimated_duration_mins estimated_fare tier');

    if (!ride) {
      return res.status(404).json({ success: false, message: 'Tracking link not found or expired' });
    }

    res.status(200).json({
      success: true,
      tracking: {
        status: ride.status,
        dropoff_location: ride.dropoff_location,
        dropoff_address: ride.dropoff_address,
        estimated_duration_mins: ride.estimated_duration_mins,
        tier: ride.tier,
        driver: ride.driver
          ? {
              name: ride.driver.name,
              current_location: ride.driver.current_location,
              vehicle: ride.driver.driver_profile?.vehicle ?? {},
            }
          : null,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/rides/nearby-drivers — Passenger Radar (Pre-Match Discovery) ───
//
//  Returns online, available, approved drivers within a configurable radius
//  of the given coordinates.  Used to render live 3D sedan models on the
//  passenger's ExecutiveMap BEFORE they request a ride.
//
//  Query params:
//    lng      — longitude (required, -180 .. 180)
//    lat      — latitude  (required, -90 .. 90)
//    radius   — search radius in metres (optional, 3000..5000, default 5000)
// ─────────────────────────────────────────────────────────────────────────────
exports.getNearbyDrivers = async (req, res) => {
  try {
    const { lng, lat, radius } = req.query;

    // ── Coordinate validation ────────────────────────────────────────────
    const lngF = parseFloat(lng);
    const latF = parseFloat(lat);

    if (isNaN(lngF) || isNaN(latF) || lngF < -180 || lngF > 180 || latF < -90 || latF > 90) {
      return res.status(400).json({
        success: false,
        message: 'Valid coordinates required: lng ∈ [-180, 180], lat ∈ [-90, 90]',
      });
    }

    // ── Dynamic radius (3 km default) ──────────────────────────────────────────
    const radiusM = Math.min(Math.max(parseInt(radius, 10) || 3000, 2000), 5000);
    const radiusKm = radiusM / 1000;

    // ── Query with full eligibility filters ───────────────────────────────
    const drivers = await findNearestDrivers([lngF, latF], radiusKm, 10);

    res.status(200).json({
      success: true,
      drivers,
      radius_m: radiusM,
    });
  } catch (error) {
    console.error('[rideController] getNearbyDrivers error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};