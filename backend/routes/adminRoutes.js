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
  getIncidents,
  createIncident,
  getAuditLogs,
  getSystemHealth,
} = require('../controllers/adminController');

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

router.route('/incidents')
  .get(getIncidents)
  .post(createIncident);

router.get('/logs', getAuditLogs);
router.get('/health', getSystemHealth);

module.exports = router;

