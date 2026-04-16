const express = require('express');
const router = express.Router();
const { protect, restrictTo } = require('../middleware/authMiddleware');
const Complaint = require('../models/Complaint');

// ─── User: Submit a complaint ───────────────────────────────────────────────
// POST /api/complaints
router.post('/', protect, async (req, res) => {
  try {
    const { rideId, subject, description, category, priority } = req.body;

    if (!subject || typeof subject !== 'string' || subject.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Subject is required',
      });
    }

    if (!description || typeof description !== 'string' || description.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Description is required',
      });
    }

    const complaint = await Complaint.create({
      user: req.user._id,
      rideId: rideId || null,
      subject: subject.trim(),
      description: description.trim(),
      category: category || 'other',
      priority: priority || 'medium',
      status: 'open',
    });

    // Populate user info for response
    await complaint.populate('user', 'name email phone');

    res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully. Our team will review it shortly.',
      complaint: {
        _id: complaint._id,
        ticketId: complaint.ticketId,
        subject: complaint.subject,
        status: complaint.status,
        createdAt: complaint.createdAt,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── User: Get their complaints ────────────────────────────────────────────
// GET /api/complaints
router.get('/', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);
    const skip = (page - 1) * limit;

    const [complaints, total] = await Promise.all([
      Complaint.find({ user: req.user._id })
        .populate('rideId', 'pickup_address dropoff_address status tier final_fare')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Complaint.countDocuments({ user: req.user._id }),
    ]);

    res.status(200).json({
      success: true,
      count: complaints.length,
      complaints,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── User: Get single complaint ─────────────────────────────────────────────
// GET /api/complaints/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const complaint = await Complaint.findOne({
      _id: req.params.id,
      user: req.user._id,
    }).populate('rideId', 'pickup_address dropoff_address status tier final_fare pickup_location dropoff_location');

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found',
      });
    }

    res.status(200).json({
      success: true,
      complaint,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
