const express = require('express');
const router = express.Router();
const {
  updateDriverStatus,
  acceptRide,
  updateRideStatus,
  getActiveRide,
  getDriverStats,
  getDriverStatsWeekly,
  getDocuments,
  updateDocuments,
  emergencySOS,
} = require('../controllers/driverController');
const { protect, restrictTo } = require('../middleware/authMiddleware');
const { uploadDriverDocuments } = require('../middleware/uploadMiddleware');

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

// Get earnings & performance metrics (today)
router.get('/stats', restrictTo('driver'), getDriverStats);

// Get earnings & performance metrics (weekly — last 7 days)
router.get('/stats/weekly', restrictTo('driver'), getDriverStatsWeekly);

// ─── Driver Documents ────────────────────────────────────────────────────────

// View uploaded documents
router.get('/documents', restrictTo('driver'), getDocuments);

// Update/re-upload documents (multipart)
router.patch('/documents', restrictTo('driver'), uploadDriverDocuments, updateDocuments);

// ─── Emergency SOS ───────────────────────────────────────────────────────────

// Trigger emergency SOS alert to admin command centre
router.post('/sos', restrictTo('driver'), emergencySOS);

module.exports = router;
