const User = require('../models/User');
const Ride = require('../models/Ride');
const Rating = require('../models/Rating');
const Transaction = require('../models/Transaction');
const { clearRideTimeout } = require('../utils/rideTimeoutEngine');

// ─── PATCH /api/driver/status — Toggle driver online/offline ─────────────────
//
//  Body: { is_online: boolean }
//  Updates driver_profile.is_online and driver_profile.is_available in the
//  database.  Only accessible by users whose role === 'driver'.
//
//  When a driver goes offline, is_available is also set to false.
//  When a driver goes online, is_available is set to true (ready for rides).
// ─────────────────────────────────────────────────────────────────────────────
exports.updateDriverStatus = async (req, res) => {
  try {
    const { is_online } = req.body;

    if (typeof is_online !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'is_online must be a boolean value',
      });
    }

    const driverId = req.user._id;

    // Verify the user has a driver_profile
    const driver = await User.findById(driverId);
    if (!driver || !driver.driver_profile) {
      return res.status(400).json({
        success: false,
        message: 'Driver profile not found. Please complete driver onboarding first.',
      });
    }

    // Check if driver is approved before allowing them to go online
    if (is_online && driver.driver_profile.account_status !== 'approved') {
      return res.status(403).json({
        success: false,
        message: `Cannot go online — your account status is '${driver.driver_profile.account_status}'. Admin approval is required.`,
      });
    }

    // Update the driver profile
    const updateFields = {
      'driver_profile.is_online': is_online,
      'driver_profile.is_available': is_online, // available when online, unavailable when offline
    };

    // When going offline, clear the current location
    if (!is_online) {
      updateFields.current_location = null;
    }

    const updatedDriver = await User.findByIdAndUpdate(
      driverId,
      { $set: updateFields },
      { returnDocument: 'after' }
    ).select('-password');

    if (!updatedDriver) {
      throw new Error('Driver update failed');
    }

    // Emit standard fleet:sync event to admin fleet map
    const io = req.app.get('io');
    if (io) {
      io.to('admins').emit('fleet:sync', {
        type: 'status',
        driverId: driverId.toString(),
        name: updatedDriver.name,
        isOnline: is_online,
        isAvailable: updatedDriver.driver_profile.is_available,
        timestamp: Date.now(),
      });
    }

    res.status(200).json({
      success: true,
      message: is_online ? 'You are now online' : 'You are now offline',
      driver_profile: updatedDriver.driver_profile,
    });
  } catch (error) {
    console.error('[driverController] updateDriverStatus error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PATCH /api/driver/ride/:id/accept — Accept an incoming ride ─────────────
exports.acceptRide = async (req, res) => {
  try {
    const { id } = req.params;
    const driverId = req.user._id;

    // Verify driver is online
    const driver = await User.findById(driverId);
    if (!driver || !driver.driver_profile?.is_online) {
      return res.status(400).json({
        success: false,
        message: 'You must be online to accept rides',
      });
    }

    // Check if driver already has an active ride
    const existingRide = await Ride.findOne({
      driver: driverId,
      status: { $nin: ['completed', 'cancelled'] },
    });
    if (existingRide) {
      return res.status(409).json({
        success: false,
        message: 'You already have an active ride. Complete it first.',
      });
    }

    // Find the ride and validate
    const ride = await Ride.findById(id);
    if (!ride) {
      return res.status(404).json({ success: false, message: 'Ride not found' });
    }
    if (ride.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Ride cannot be accepted — current status is '${ride.status}'`,
      });
    }
    if (ride.driver) {
      return res.status(409).json({
        success: false,
        message: 'This ride has already been assigned to another driver',
      });
    }

    // Accept the ride
    ride.status = 'accepted';
    ride.driver = driverId;
    await ride.save();

    // Clear Ghost Ride timeout since driver accepted
    clearRideTimeout(id);

    // Update driver availability + active ride ref
    await User.findByIdAndUpdate(driverId, {
      $set: {
        'driver_profile.is_available': false,
        active_ride: ride._id,
      },
    });

    // Update passenger's active ride (should already be set, but ensure)
    await User.findByIdAndUpdate(ride.passenger, { active_ride: ride._id });

    // Populate driver info for the socket event
    const populatedRide = await Ride.findById(ride._id)
      .populate('driver', 'name profilePhoto phone driver_profile')
      .populate('passenger', 'name profilePhoto phone');

    // Emit to ride room — passenger + admin see the match
    const io = req.app.get('io');
    if (io) {
      io.to(`ride:${ride._id}`).emit('ride:matched', {
        rideId: ride._id.toString(),
        driver: {
          _id: populatedRide.driver._id,
          name: populatedRide.driver.name,
          profilePhoto: populatedRide.driver.profilePhoto,
          phone: populatedRide.driver.phone,
          rating: populatedRide.driver.driver_profile?.average_rating ?? 5.0,
          totalTrips: populatedRide.driver.driver_profile?.total_trips ?? 0,
          vehicle: populatedRide.driver.driver_profile?.vehicle ?? {},
        },
        status: 'accepted',
      });

      io.to(`ride:${ride._id}`).emit('ride:status-change', {
        rideId: ride._id.toString(),
        status: 'accepted',
      });

      // Notify passenger directly
      io.to(`user:${ride.passenger._id || ride.passenger}`).emit('ride:matched', {
        rideId: ride._id.toString(),
        driver: {
          _id: populatedRide.driver._id,
          name: populatedRide.driver.name,
          profilePhoto: populatedRide.driver.profilePhoto,
          phone: populatedRide.driver.phone,
          rating: populatedRide.driver.driver_profile?.average_rating ?? 5.0,
          totalTrips: populatedRide.driver.driver_profile?.total_trips ?? 0,
          vehicle: populatedRide.driver.driver_profile?.vehicle ?? {},
        },
        status: 'accepted',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Ride accepted',
      ride: populatedRide,
    });
  } catch (error) {
    console.error('[driverController] acceptRide error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PATCH /api/driver/ride/:id/status — Update ride through 2-leg sequence ──
//
//  Valid transitions (enforced in order):
//    accepted → en_route_to_pickup → arrived → in_progress → completed
//
//  "en_route_to_pickup" = Leg 1 (Driver → Pickup)
//  "in_progress"        = Leg 2 (Pickup → Destination)
// ─────────────────────────────────────────────────────────────────────────────
const STATUS_SEQUENCE = ['accepted', 'en_route_to_pickup', 'arrived', 'in_progress', 'completed'];

exports.updateRideStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const driverId = req.user._id;

    if (!status || !STATUS_SEQUENCE.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${STATUS_SEQUENCE.join(', ')}`,
      });
    }

    const ride = await Ride.findById(id);
    if (!ride) {
      return res.status(404).json({ success: false, message: 'Ride not found' });
    }

    // Verify this driver owns the ride
    if (!ride.driver || ride.driver.toString() !== driverId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not the assigned driver for this ride',
      });
    }

    // Enforce sequential status transition
    const currentIdx = STATUS_SEQUENCE.indexOf(ride.status);
    const nextIdx = STATUS_SEQUENCE.indexOf(status);

    if (nextIdx !== currentIdx + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid transition: '${ride.status}' → '${status}'. Next valid status is '${STATUS_SEQUENCE[currentIdx + 1] || 'none'}'`,
      });
    }

    // Update status
    ride.status = status;

    // On completion — finalize the ride
    if (status === 'completed') {
      ride.final_fare = ride.estimated_fare;

      // Create a Transaction record for earnings tracking
      await Transaction.create({
        user: driverId,
        ride: ride._id,
        amount: ride.final_fare,
        type: 'ride_payment',
        status: 'completed',
        payment_method: 'cash', // Default — extend when payment gateway is added
        description: `Ride payment: ${ride.pickup_address || 'Pickup'} → ${ride.dropoff_address || 'Destination'}`,
        processed_at: new Date(),
      });

      // Clear active_ride for both parties + make driver available again
      await Promise.all([
        User.findByIdAndUpdate(driverId, {
          $set: { active_ride: null, 'driver_profile.is_available': true },
          $inc: { 'driver_profile.total_trips': 1 },
        }),
        User.findByIdAndUpdate(ride.passenger, { $set: { active_ride: null } }),
      ]);
    }

    await ride.save();

    // Emit to ride room
    const io = req.app.get('io');
    if (io) {
      io.to(`ride:${ride._id}`).emit('ride:status-change', {
        rideId: ride._id.toString(),
        status: ride.status,
        final_fare: ride.final_fare,
      });
    }

    res.status(200).json({
      success: true,
      message: `Ride status updated to '${status}'`,
      ride: {
        _id: ride._id,
        status: ride.status,
        final_fare: ride.final_fare,
      },
    });
  } catch (error) {
    console.error('[driverController] updateRideStatus error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/driver/active-ride — Fetch driver's current active ride ────────
exports.getActiveRide = async (req, res) => {
  try {
    const driverId = req.user._id;

    const activeRide = await Ride.findOne({
      driver: driverId,
      status: { $nin: ['completed', 'cancelled'] },
    })
      .populate('passenger', 'name profilePhoto phone')
      .sort({ createdAt: -1 });

    if (!activeRide) {
      return res.status(404).json({
        success: false,
        message: 'No active ride found',
      });
    }

    res.status(200).json({ success: true, ride: activeRide });
  } catch (error) {
    console.error('[driverController] getActiveRide error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/driver/stats — Driver earnings & performance metrics ───────────
//
//  Returns:
//    todayEarnings  — sum of final_fare for completed rides today
//    totalRides     — count of completed rides for this driver
//    acceptanceRate — % of rides accepted vs total offered (approximation)
//    averageRating  — from Rating model
//    totalEarnings  — all-time earnings
// ─────────────────────────────────────────────────────────────────────────────
exports.getDriverStats = async (req, res) => {
  try {
    const driverId = req.user._id;

    // Start of today (midnight IST → UTC)
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    // Pipeline 1: Ride-based stats
    const [rideStats] = await Ride.aggregate([
      { $match: { driver: driverId, status: 'completed' } },
      {
        $group: {
          _id: null,
          totalRides: { $sum: 1 },
          totalEarnings: { $sum: { $ifNull: ['$final_fare', '$estimated_fare'] } },
          todayEarnings: {
            $sum: {
              $cond: [
                { $gte: ['$updatedAt', todayStart] },
                { $ifNull: ['$final_fare', '$estimated_fare'] },
                0,
              ],
            },
          },
          todayRides: {
            $sum: {
              $cond: [{ $gte: ['$updatedAt', todayStart] }, 1, 0],
            },
          },
        },
      },
    ]);

    // Pipeline 2: Acceptance rate (completed + cancelled-by-driver)
    const [acceptStats] = await Ride.aggregate([
      { $match: { driver: driverId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
        },
      },
    ]);

    // Pipeline 3: Average rating
    const [ratingStats] = await Rating.aggregate([
      { $match: { reviewee: driverId, rating_type: 'passenger_to_driver' } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$score' },
          totalRatings: { $sum: 1 },
        },
      },
    ]);

    // Driver's profile data for hours online (approximation)
    const driver = await User.findById(driverId).select('driver_profile');
    const hoursOnline = driver?.driver_profile?.is_online ? 1 : 0; // placeholder

    const acceptanceRate = acceptStats?.total
      ? Math.round((acceptStats.completed / acceptStats.total) * 100)
      : 100;

    res.status(200).json({
      success: true,
      stats: {
        todayEarnings: rideStats?.todayEarnings ?? 0,
        todayRides: rideStats?.todayRides ?? 0,
        totalRides: rideStats?.totalRides ?? 0,
        totalEarnings: rideStats?.totalEarnings ?? 0,
        acceptanceRate,
        averageRating: ratingStats?.averageRating
          ? parseFloat(ratingStats.averageRating.toFixed(2))
          : driver?.driver_profile?.average_rating ?? 5.0,
        totalRatings: ratingStats?.totalRatings ?? 0,
        hoursOnline,
      },
    });
  } catch (error) {
    console.error('[driverController] getDriverStats error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/driver/stats/weekly — 7-day earnings & performance ─────────────
exports.getDriverStatsWeekly = async (req, res) => {
  try {
    const driverId = req.user._id;

    // Start of 7 days ago (midnight)
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 7);
    weekStart.setHours(0, 0, 0, 0);

    // Pipeline: Ride-based stats for the last 7 days
    const [rideStats] = await Ride.aggregate([
      { $match: { driver: driverId, status: 'completed', updatedAt: { $gte: weekStart } } },
      {
        $group: {
          _id: null,
          totalRides: { $sum: 1 },
          totalEarnings: { $sum: { $ifNull: ['$final_fare', '$estimated_fare'] } },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      stats: {
        weeklyEarnings: rideStats?.totalEarnings ?? 0,
        weeklyRides: rideStats?.totalRides ?? 0,
        period: '7d',
        from: weekStart.toISOString(),
      },
    });
  } catch (error) {
    console.error('[driverController] getDriverStatsWeekly error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/driver/documents — View uploaded driver documents ──────────────
exports.getDocuments = async (req, res) => {
  try {
    const driver = await User.findById(req.user._id).select('driver_profile.documents driver_profile.account_status');

    if (!driver || !driver.driver_profile) {
      return res.status(404).json({
        success: false,
        message: 'Driver profile not found. Please complete driver onboarding first.',
      });
    }

    res.status(200).json({
      success: true,
      documents: driver.driver_profile.documents || {},
      account_status: driver.driver_profile.account_status,
    });
  } catch (error) {
    console.error('[driverController] getDocuments error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PATCH /api/driver/documents — Update driver documents (multipart) ───────
//
//  Accepts multipart file uploads for: license, registration, insurance.
//  Only updates fields that have new files — existing documents are preserved.
// ─────────────────────────────────────────────────────────────────────────────
exports.updateDocuments = async (req, res) => {
  try {
    const driver = await User.findById(req.user._id);

    if (!driver || !driver.driver_profile) {
      return res.status(404).json({
        success: false,
        message: 'Driver profile not found. Please complete driver onboarding first.',
      });
    }

    const docs = { ...(driver.driver_profile.documents || {}) };

    // Process uploaded files — only update fields with new uploads
    if (req.files) {
      if (req.files.license && req.files.license[0]) {
        docs.license = `/uploads/documents/${req.files.license[0].filename}`;
      }
      if (req.files.registration && req.files.registration[0]) {
        docs.registration = `/uploads/documents/${req.files.registration[0].filename}`;
      }
      if (req.files.insurance && req.files.insurance[0]) {
        docs.insurance = `/uploads/documents/${req.files.insurance[0].filename}`;
      }
    }

    // Check that at least one file was uploaded
    const hasNewFiles = req.files && (req.files.license || req.files.registration || req.files.insurance);
    if (!hasNewFiles) {
      return res.status(400).json({
        success: false,
        message: 'Please upload at least one document (license, registration, or insurance)',
      });
    }

    // Update driver profile
    driver.driver_profile.documents = docs;
    await driver.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      message: 'Documents updated successfully',
      documents: docs,
    });
  } catch (error) {
    console.error('[driverController] updateDocuments error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── POST /api/driver/sos — Emergency SOS alert ─────────────────────────────
//
//  Flags the driver's active ride and emits an emergency:alert event
//  to the admin room via Socket.io.
// ─────────────────────────────────────────────────────────────────────────────
exports.emergencySOS = async (req, res) => {
  try {
    const driverId = req.user._id;
    const { message } = req.body;

    // Find the driver's active ride
    const activeRide = await Ride.findOne({
      driver: driverId,
      status: { $nin: ['completed', 'cancelled'] },
    }).populate('passenger', 'name phone');

    const driver = await User.findById(driverId).select('name phone current_location');

    // Emit emergency alert to admins regardless of active ride
    const io = req.app.get('io');
    if (io) {
      io.to('admins').emit('emergency:alert', {
        driverId: driverId.toString(),
        driverName: driver?.name || 'Unknown',
        driverPhone: driver?.phone || '',
        location: driver?.current_location?.coordinates || null,
        rideId: activeRide?._id?.toString() || null,
        passengerName: activeRide?.passenger?.name || null,
        passengerPhone: activeRide?.passenger?.phone || null,
        message: message || 'Emergency SOS triggered',
        timestamp: Date.now(),
      });
    }

    // Create notification record for audit trail
    const Notification = require('../models/Notification');

    // Find admin users to notify
    const admins = await User.find({
      role: { $in: ['admin', 'super_admin'] },
    }).select('_id');

    if (admins.length > 0) {
      const notifications = admins.map((admin) => ({
        user: admin._id,
        type: 'emergency',
        title: '🚨 Emergency SOS',
        message: `Driver ${driver?.name || 'Unknown'} triggered SOS${activeRide ? ` during ride #${activeRide._id.toString().slice(-6)}` : ''}. ${message || ''}`,
        related_ride: activeRide?._id || null,
        read: false,
      }));
      await Notification.insertMany(notifications);
    }

    res.status(200).json({
      success: true,
      message: 'Emergency SOS alert sent to command centre',
    });
  } catch (error) {
    console.error('[driverController] emergencySOS error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

