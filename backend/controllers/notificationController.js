// ═══════════════════════════════════════════════════════════════════════════
//  notificationController.js — Notification CRUD
//
//  GET   /api/notifications           — Fetch user's notifications (paginated)
//  PATCH /api/notifications/:id/read  — Mark single notification as read
//  PATCH /api/notifications/read-all  — Mark all notifications as read
// ═══════════════════════════════════════════════════════════════════════════

const Notification = require('../models/Notification');

// ─── GET /api/notifications ──────────────────────────────────────────────────
exports.getNotifications = async (req, res) => {
  try {
    const userId = req.user._id;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 50);
    const skip = (page - 1) * limit;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find({ user: userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments({ user: userId }),
      Notification.countDocuments({ user: userId, read: false }),
    ]);

    res.status(200).json({
      success: true,
      notifications,
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('[notificationController] getNotifications error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PATCH /api/notifications/:id/read ───────────────────────────────────────
exports.markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const notification = await Notification.findOneAndUpdate(
      { _id: id, user: userId },
      { $set: { read: true } },
      { returnDocument: 'after' }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    res.status(200).json({ success: true, notification });
  } catch (error) {
    console.error('[notificationController] markAsRead error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── PATCH /api/notifications/read-all ───────────────────────────────────────
exports.markAllAsRead = async (req, res) => {
  try {
    const userId = req.user._id;

    const result = await Notification.updateMany(
      { user: userId, read: false },
      { $set: { read: true } }
    );

    res.status(200).json({
      success: true,
      message: `${result.modifiedCount} notification(s) marked as read`,
    });
  } catch (error) {
    console.error('[notificationController] markAllAsRead error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};
