const express = require('express');
const router = express.Router();
const {
  requestRide,
  getActiveRide,
  cancelRide,
  getRideHistory,
  getRideById,
  getFareEstimate,
} = require('../controllers/rideController');
const { protect } = require('../middleware/authMiddleware');

// All ride routes require authentication
router.use(protect);

// ─── Passenger Ride Endpoints ────────────────────────────────────────────────

// Get fare estimates (no booking)
router.get('/estimate', getFareEstimate);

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

module.exports = router;
