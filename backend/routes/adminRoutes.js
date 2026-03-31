// ═══════════════════════════════════════════════════════════════════════════
//  adminRoutes.js — Routes for Admin operations
//
//  All routes require authentication + admin/super_admin role.
//  Mounted at /api/admin in server.js.
// ═══════════════════════════════════════════════════════════════════════════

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

module.exports = router;
