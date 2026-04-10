const express = require('express');
const router = express.Router();
const { sendMessage, getMessages } = require('../controllers/chatController');
const { protect } = require('../middleware/authMiddleware');

// All chat routes require authentication
router.use(protect);

// Send a message in a ride chat
router.post('/:rideId', sendMessage);

// Get all messages for a ride
router.get('/:rideId', getMessages);

module.exports = router;
