const express = require('express');
const router = express.Router();
const { protect, restrictTo } = require('../middleware/authMiddleware');
const {
  getPendingDrivers,
  getAllDrivers,
  getDriverById,
  updateDriverStatus,
  approveDriver,
  rejectDriver,
  requestReupload,
  getActiveRides,
  getArchivedRides,
  getRevenueMetrics,
  getTransactions,
  getFleetAssets,
  broadcastNotification,
  getSurgeZones,
  createSurgeZone,
  updateSurgeZone,
  deleteSurgeZone,
  getIncidents,
  createIncident,
  getAuditLogs,
  getSystemHealth,
} = require('../controllers/adminController');
const { logAdminAction } = require('../utils/auditLog');

// All routes below require admin or super_admin role
router.use(protect, restrictTo('admin', 'super_admin'));

// GET  /api/admin/drivers/pending      → list pending driver applications
router.get('/drivers/pending', getPendingDrivers);

// GET  /api/admin/drivers?status=...   → list all drivers (optional filter)
router.get('/drivers', getAllDrivers);

// GET  /api/admin/drivers/:id          → get single driver by ID
router.get('/drivers/:id', getDriverById);

// PATCH /api/admin/drivers/:id/status  → approve / reject / suspend a driver (legacy)
router.patch('/drivers/:id/status', updateDriverStatus);

// PATCH /api/admin/drivers/:id/approve → approve a driver
router.patch('/drivers/:id/approve', approveDriver);

// PATCH /api/admin/drivers/:id/reject  → reject a driver (requires reason)
router.patch('/drivers/:id/reject', rejectDriver);

// PATCH /api/admin/drivers/:id/reupload → request document reupload
router.patch('/drivers/:id/reupload', requestReupload);

// ── Ride & Revenue Endpoints ──────────────────────────────────────────────
// GET  /api/admin/rides/active          → all non-terminal rides (fleet monitoring)
router.get('/rides/active', getActiveRides);

// GET  /api/admin/rides/archive         → terminal rides with pagination & filters
router.get('/rides/archive', getArchivedRides);

// GET  /api/admin/metrics/revenue       → aggregated revenue & ride metrics
router.get('/metrics/revenue', getRevenueMetrics);

// GET  /api/admin/transactions          → paginated transaction ledger
router.get('/transactions', getTransactions);

// ── Fleet Assets & Broadcast ───────────────────────────────────────────────────
// GET  /api/admin/fleet-assets           → vehicle management ledger
router.get('/fleet-assets', getFleetAssets);

// POST /api/admin/broadcast              → send broadcast notification
router.post('/broadcast', broadcastNotification);

// ── Secondary Admin Models ──────────────────────────────────────────────────
router.route('/surge')
  .get(getSurgeZones)
  .post(createSurgeZone);

router.route('/surge/:id')
  .put(updateSurgeZone)
  .delete(deleteSurgeZone);

router.route('/incidents')
  .get(getIncidents)
  .post(createIncident);

// ── Complaint Management ─────────────────────────────────────────────────────
router.get('/complaints', async (req, res) => {
  try {
    const Complaint = require('../models/Complaint');
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.category) filter.category = req.query.category;

    const [complaints, total] = await Promise.all([
      Complaint.find(filter)
        .populate('user', 'name email phone role')
        .populate('rideId', 'pickup_address dropoff_address status tier final_fare')
        .populate('resolvedBy', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Complaint.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: complaints.length,
      complaints,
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
});

router.patch('/complaints/:id/status', async (req, res) => {
  try {
    const Complaint = require('../models/Complaint');
    const { status, adminNotes } = req.body;

    if (!status || !['open', 'in_review', 'resolved', 'closed'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: open, in_review, resolved, closed',
      });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found',
      });
    }

    complaint.status = status;
    if (adminNotes !== undefined) complaint.adminNotes = adminNotes;
    if (status === 'resolved' || status === 'closed') {
      complaint.resolvedAt = new Date();
      complaint.resolvedBy = req.user._id;
    }

    await complaint.save();

    // Log admin action
    const AuditLog = require('../models/AuditLog');
    await AuditLog.create({
      action: status === 'resolved' ? 'config' : 'override',
      adminId: req.user._id,
      entityType: 'Complaint',
      entityId: complaint._id,
      details: {
        type: 'complaint_status_update',
        previousStatus: complaint.status,
        newStatus: status,
        ticketId: complaint.ticketId,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Complaint status updated',
      complaint,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/logs', getAuditLogs);
router.get('/health', getSystemHealth);

module.exports = router;

