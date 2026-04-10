// ═══════════════════════════════════════════════════════════════════════════
//  adminController.js — Admin-only operations
//
//  Endpoints for managing the driver approval workflow.
//  All routes require `protect` + `restrictTo('admin', 'super_admin')`.
// ═══════════════════════════════════════════════════════════════════════════

const User = require('../models/User');
const Ride = require('../models/Ride');
const Transaction = require('../models/Transaction');
const sendEmail = require('../utils/sendEmail');
const emailTemplates = require('../utils/emailTemplates');

// ─── Valid status transitions ──────────────────────────────────────────────
const VALID_TRANSITIONS = {
  pending: ['approved', 'rejected', 'reupload_required'],
  reupload_required: ['approved', 'rejected', 'reupload_required'],
  approved: ['suspended'],
  rejected: ['pending'], // Allow re-application
  suspended: ['approved'],
};

// ─── GET /api/admin/drivers/pending ────────────────────────────────────────
// Fetch all drivers whose account_status is 'pending' or 'reupload_required'
exports.getPendingDrivers = async (req, res) => {
  try {
    const drivers = await User.find({
      role: 'driver',
      'driver_profile.account_status': { $in: ['pending', 'reupload_required'] },
    }).select('-password');

    res.status(200).json({
      success: true,
      count: drivers.length,
      drivers,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/admin/drivers ────────────────────────────────────────────────
// Fetch all drivers with optional status filter: ?status=approved
exports.getAllDrivers = async (req, res) => {
  try {
    const filter = { role: 'driver' };

    // Optional query filter
    const { status } = req.query;
    if (status && ['pending', 'approved', 'rejected', 'suspended', 'reupload_required'].includes(status)) {
      filter['driver_profile.account_status'] = status;
    }

    const drivers = await User.find(filter).select('-password');

    res.status(200).json({
      success: true,
      count: drivers.length,
      drivers,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PATCH /api/admin/drivers/:id/approve ──────────────────────────────────
// Approve a driver application
exports.approveDriver = async (req, res) => {
  try {
    const { id } = req.params;

    const driver = await User.findOne({ _id: id, role: 'driver' });
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found',
      });
    }

    if (!driver.driver_profile) {
      return res.status(400).json({
        success: false,
        message: 'This user does not have a driver profile',
      });
    }

    const currentStatus = driver.driver_profile.account_status;

    // Validate status transition
    if (!VALID_TRANSITIONS[currentStatus]?.includes('approved')) {
      return res.status(400).json({
        success: false,
        message: `Cannot approve driver with status '${currentStatus}'`,
      });
    }

    // Already approved
    if (currentStatus === 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Driver is already approved',
      });
    }

    // Update status and generate activation token
    driver.driver_profile.account_status = 'approved';
    driver.driver_profile.rejection_reason = '';
    driver.driver_profile.reupload_reason = '';

    const activationToken = driver.createActivationToken();
    // Clear reupload token if exists
    driver.reuploadToken = undefined;
    driver.reuploadExpires = undefined;

    await driver.save({ validateBeforeSave: false });

    const activationUrl = `${process.env.FRONTEND_URL}/driver-activate/${activationToken}`;

    // Send approval email
    let emailSent = false;
    try {
      const template = emailTemplates.driverApproval({
        driverName: driver.name,
        activationUrl,
      });

      await sendEmail({
        email: driver.email,
        subject: template.subject,
        message: template.text,
        html: template.html,
      });
      emailSent = true;
    } catch (err) {
      console.error('Approval email could not be sent:', err);
    }

    // Log admin action
    console.log(`[ADMIN_ACTION] Driver approved: ${driver.email} by admin: ${req.user.email}`);

    const driverObj = driver.toObject();
    delete driverObj.password;

    res.status(200).json({
      success: true,
      message: 'Driver approved successfully',
      emailSent,
      driver: driverObj,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PATCH /api/admin/drivers/:id/reject ───────────────────────────────────
// Reject a driver application (requires reason)
exports.rejectDriver = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    // Validate rejection reason is provided
    if (!reason || typeof reason !== 'string' || reason.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is required',
      });
    }

    const driver = await User.findOne({ _id: id, role: 'driver' });
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found',
      });
    }

    if (!driver.driver_profile) {
      return res.status(400).json({
        success: false,
        message: 'This user does not have a driver profile',
      });
    }

    const currentStatus = driver.driver_profile.account_status;

    // Validate status transition
    if (!VALID_TRANSITIONS[currentStatus]?.includes('rejected')) {
      return res.status(400).json({
        success: false,
        message: `Cannot reject driver with status '${currentStatus}'`,
      });
    }

    // Update status and store reason
    driver.driver_profile.account_status = 'rejected';
    driver.driver_profile.rejection_reason = reason.trim();
    driver.driver_profile.reupload_reason = '';

    // Clear any tokens
    driver.activationToken = undefined;
    driver.activationExpires = undefined;
    driver.reuploadToken = undefined;
    driver.reuploadExpires = undefined;

    await driver.save({ validateBeforeSave: false });

    // Send rejection email
    let emailSent = false;
    try {
      const template = emailTemplates.driverRejection({
        driverName: driver.name,
        reason: reason.trim(),
      });

      await sendEmail({
        email: driver.email,
        subject: template.subject,
        message: template.text,
        html: template.html,
      });
      emailSent = true;
    } catch (err) {
      console.error('Rejection email could not be sent:', err);
    }

    // Log admin action
    console.log(`[ADMIN_ACTION] Driver rejected: ${driver.email} by admin: ${req.user.email} | Reason: ${reason.trim()}`);

    const driverObj = driver.toObject();
    delete driverObj.password;

    res.status(200).json({
      success: true,
      message: 'Driver rejected successfully',
      emailSent,
      driver: driverObj,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PATCH /api/admin/drivers/:id/reupload ─────────────────────────────────
// Request document reupload from driver
exports.requestReupload = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const driver = await User.findOne({ _id: id, role: 'driver' });
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found',
      });
    }

    if (!driver.driver_profile) {
      return res.status(400).json({
        success: false,
        message: 'This user does not have a driver profile',
      });
    }

    const currentStatus = driver.driver_profile.account_status;

    // Validate status transition
    if (!VALID_TRANSITIONS[currentStatus]?.includes('reupload_required')) {
      return res.status(400).json({
        success: false,
        message: `Cannot request reupload for driver with status '${currentStatus}'`,
      });
    }

    // Update status and generate reupload token
    driver.driver_profile.account_status = 'reupload_required';
    driver.driver_profile.reupload_reason = reason?.trim() || '';

    const reuploadToken = driver.createReuploadToken();

    // Clear activation token if exists
    driver.activationToken = undefined;
    driver.activationExpires = undefined;

    await driver.save({ validateBeforeSave: false });

    const reuploadUrl = `${process.env.FRONTEND_URL}/driver-reupload/${reuploadToken}`;

    // Send reupload request email
    let emailSent = false;
    try {
      const template = emailTemplates.driverReuploadRequest({
        driverName: driver.name,
        reason: reason?.trim() || '',
        reuploadUrl,
      });

      await sendEmail({
        email: driver.email,
        subject: template.subject,
        message: template.text,
        html: template.html,
      });
      emailSent = true;
    } catch (err) {
      console.error('Reupload request email could not be sent:', err);
    }

    // Log admin action
    console.log(`[ADMIN_ACTION] Reupload requested for: ${driver.email} by admin: ${req.user.email}${reason ? ` | Reason: ${reason.trim()}` : ''}`);

    const driverObj = driver.toObject();
    delete driverObj.password;

    res.status(200).json({
      success: true,
      message: 'Reupload request sent successfully',
      emailSent,
      driver: driverObj,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PATCH /api/admin/drivers/:id/status (legacy, backward compatible) ─────
// Update a driver's account_status - routes to specific handlers
exports.updateDriverStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    // Validate the incoming status
    const validStatuses = ['approved', 'rejected', 'suspended', 'reupload_required'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
      });
    }

    // Route to specific handlers
    if (status === 'approved') {
      req.params.id = id;
      return exports.approveDriver(req, res);
    }

    if (status === 'rejected') {
      req.body.reason = reason;
      return exports.rejectDriver(req, res);
    }

    if (status === 'reupload_required') {
      req.body.reason = reason;
      return exports.requestReupload(req, res);
    }

    // Handle suspended status
    const driver = await User.findOne({ _id: id, role: 'driver' });
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found',
      });
    }

    if (!driver.driver_profile) {
      return res.status(400).json({
        success: false,
        message: 'This user does not have a driver profile',
      });
    }

    const currentStatus = driver.driver_profile.account_status;

    // Validate transition for suspended
    if (!VALID_TRANSITIONS[currentStatus]?.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${currentStatus}' to '${status}'`,
      });
    }

    driver.driver_profile.account_status = status;
    await driver.save({ validateBeforeSave: false });

    // Log admin action
    console.log(`[ADMIN_ACTION] Driver status changed to '${status}': ${driver.email} by admin: ${req.user.email}`);

    const driverObj = driver.toObject();
    delete driverObj.password;

    res.status(200).json({
      success: true,
      message: `Driver status updated to '${status}'`,
      driver: driverObj,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/admin/drivers/:id ────────────────────────────────────────────
// Get a single driver by ID
exports.getDriverById = async (req, res) => {
  try {
    const { id } = req.params;

    const driver = await User.findOne({ _id: id, role: 'driver' }).select('-password');
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found',
      });
    }

    res.status(200).json({
      success: true,
      driver,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ═══════════════════════════════════════════════════════════════════════════
//  RIDE & REVENUE ADMIN ENDPOINTS
//  Equivalent to requireAdmin / requireSuperAdmin middleware protection.
//  All routes use `protect + restrictTo('admin', 'super_admin')`.
// ═══════════════════════════════════════════════════════════════════════════

// ─── GET /api/admin/rides/active ───────────────────────────────────────────
// Fetch all rides currently in a non-terminal state (fleet monitoring)
exports.getActiveRides = async (req, res) => {
  try {
    const activeStatuses = ['pending', 'accepted', 'en_route_to_pickup', 'arrived', 'in_progress'];

    const rides = await Ride.find({ status: { $in: activeStatuses } })
      .populate('passenger', 'name phone profilePhoto')
      .populate('driver', 'name phone profilePhoto driver_profile')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      count: rides.length,
      rides,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/admin/rides/archive ──────────────────────────────────────────
// Fetch terminal rides (completed, cancelled) with pagination & filters
exports.getArchivedRides = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const skip = (page - 1) * limit;

    // Build filter
    const filter = { status: { $in: ['completed', 'cancelled'] } };

    // Optional filters
    if (req.query.driverId) filter.driver = req.query.driverId;
    if (req.query.passengerId) filter.passenger = req.query.passengerId;
    if (req.query.status && ['completed', 'cancelled'].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const [rides, total] = await Promise.all([
      Ride.find(filter)
        .populate('passenger', 'name phone profilePhoto')
        .populate('driver', 'name phone profilePhoto driver_profile')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Ride.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: rides.length,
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

// ─── GET /api/admin/metrics/revenue ────────────────────────────────────────
// Aggregated revenue & ride metrics for the admin KPI strip
exports.getRevenueMetrics = async (req, res) => {
  try {
    // Rolling 24-hour window (NOT midnight-based)
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

    // Pipeline 1: Transaction-based revenue
    const [txnStats] = await Transaction.aggregate([
      { $match: { status: 'completed', type: 'ride_payment' } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$amount' },
          todayRevenue: {
            $sum: {
              $cond: [{ $gte: ['$createdAt', last24h] }, '$amount', 0],
            },
          },
          totalTransactions: { $sum: 1 },
        },
      },
    ]);

    // Pipeline 2: Ride statistics (uses final_fare, falls back to estimated_fare)
    const [rideStats] = await Ride.aggregate([
      { $match: { status: 'completed' } },
      {
        $group: {
          _id: null,
          totalRides: { $sum: 1 },
          avgFare: {
            $avg: { $ifNull: ['$final_fare', '$estimated_fare'] },
          },
        },
      },
    ]);

    // Pipeline 3: Currently active rides count
    const activeRidesCount = await Ride.countDocuments({
      status: { $in: ['pending', 'accepted', 'en_route_to_pickup', 'arrived', 'in_progress'] },
    });

    // Pipeline 4: Available drivers count
    const availableDriversCount = await User.countDocuments({
      role: 'driver',
      'driver_profile.account_status': 'approved',
      'driver_profile.is_online': true,
      'driver_profile.is_available': true,
    });

    res.status(200).json({
      success: true,
      metrics: {
        totalRevenue: txnStats?.totalRevenue ?? 0,
        todayRevenue: txnStats?.todayRevenue ?? 0,
        totalTransactions: txnStats?.totalTransactions ?? 0,
        totalCompletedRides: rideStats?.totalRides ?? 0,
        avgFare: Math.round(rideStats?.avgFare ?? 0),
        activeRides: activeRidesCount,
        availableDrivers: availableDriversCount,
        currentSurgeMultiplier: 1.0, // Placeholder — no surge model yet
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/admin/transactions ───────────────────────────────────────────
// Paginated transaction ledger with user & ride population
exports.getTransactions = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.type) filter.type = req.query.type;

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .populate('user', 'name email role')
        .populate('ride', 'pickup_address dropoff_address tier status estimated_fare final_fare')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Transaction.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: transactions.length,
      transactions,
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

