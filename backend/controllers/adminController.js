// ═══════════════════════════════════════════════════════════════════════════
//  adminController.js — Admin-only operations
//
//  Endpoints for managing the driver approval workflow.
//  All routes require `protect` + `restrictTo('admin', 'super_admin')`.
// ═══════════════════════════════════════════════════════════════════════════

const User = require('../models/User');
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
