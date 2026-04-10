const express = require('express');
const router = express.Router();
const {
  updateDriverStatus,
  acceptRide,
  updateRideStatus,
  getActiveRide,
  getDriverStats,
} = require('../controllers/driverController');
const { protect, restrictTo } = require('../middleware/authMiddleware');

// All driver routes require authentication + driver role
router.use(protect);

// ─── Driver Status Endpoints ─────────────────────────────────────────────────

// Toggle online/offline status
router.patch('/status', restrictTo('driver'), updateDriverStatus);

// ─── Driver Ride Lifecycle ───────────────────────────────────────────────────

// Accept an incoming ride request
router.patch('/ride/:id/accept', restrictTo('driver'), acceptRide);

// Update ride status through 2-leg sequence
router.patch('/ride/:id/status', restrictTo('driver'), updateRideStatus);

// Fetch driver's current active ride
router.get('/active-ride', restrictTo('driver'), getActiveRide);

// ─── Driver Stats & Earnings ─────────────────────────────────────────────────

// Get earnings & performance metrics
router.get('/stats', restrictTo('driver'), getDriverStats);

module.exports = router;

