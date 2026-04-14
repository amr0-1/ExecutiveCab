const express = require('express');
const router = express.Router();
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
} = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');

// All notification routes require authentication
router.use(protect);

// GET /api/notifications — Fetch user's notifications (paginated)
router.get('/', getNotifications);

// PATCH /api/notifications/read-all — Mark all as read (order matters: before :id)
router.patch('/read-all', markAllAsRead);

// PATCH /api/notifications/:id/read — Mark single as read
router.patch('/:id/read', markAsRead);

module.exports = router;
