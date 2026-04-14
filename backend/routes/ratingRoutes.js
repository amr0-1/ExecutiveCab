const express = require('express');
const router = express.Router();
const { createRating, getRatingsForUser } = require('../controllers/ratingController');
const { protect } = require('../middleware/authMiddleware');

// All rating routes require authentication
router.use(protect);

// POST /api/ratings — Submit a rating for a completed ride
router.post('/', createRating);

// GET /api/ratings/:userId — Fetch ratings & breakdown for a user
router.get('/:userId', getRatingsForUser);

module.exports = router;
