const express = require('express');
const router = express.Router();
const {
  requestRide,
  getActiveRide,
  cancelRide,
  getRideHistory,
  getRideById,
  getFareEstimate,
  submitRating,
  generateTrackingToken,
  getPublicTracking,
  getNearbyDrivers,
} = require('../controllers/rideController');
const { protect, restrictTo } = require('../middleware/authMiddleware');

// ─── Public Route (NO authentication required) ──────────────────────────────

// GET /api/rides/track/:token — public ride tracking for Share ETA
router.get('/track/:token', getPublicTracking);

// ─── All routes below require authentication ────────────────────────────────
router.use(protect);

// ─── Passenger Ride Endpoints ────────────────────────────────────────────────

// Get fare estimates (no booking)
router.get('/estimate', getFareEstimate);

// Get nearby drivers for passenger radar (pre-match discovery)
router.get('/nearby-drivers', restrictTo('passenger'), getNearbyDrivers);

// Request a new ride
router.post('/', requestRide);

// Get current active ride
router.get('/active', getActiveRide);

// Get paginated ride history
router.get('/history', getRideHistory);

// Get single ride by ID
router.get('/:id', getRideById);

// Cancel a ride
router.patch('/:id/cancel', cancelRide);

// ─── Rating & Sharing ────────────────────────────────────────────────────────

// Submit a rating for a completed ride
router.post('/:id/rate', submitRating);

// Generate a public tracking link
router.post('/:id/share', generateTrackingToken);

module.exports = router;
