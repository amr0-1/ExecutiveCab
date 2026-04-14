// ═══════════════════════════════════════════════════════════════════════════
//  ratingController.js — Rating CRUD for drivers & passengers
//
//  POST /api/ratings        — Create a rating (prevent duplicates per ride)
//  GET  /api/ratings/:userId — Fetch ratings for a user with breakdown
// ═══════════════════════════════════════════════════════════════════════════

const Rating = require('../models/Rating');
const Ride = require('../models/Ride');

// ─── POST /api/ratings — Submit a rating ─────────────────────────────────────
exports.createRating = async (req, res) => {
  try {
    const { rideId, score, comment, ratingType } = req.body;
    const reviewerId = req.user._id;

    // Validate required fields
    if (!rideId || !score || !ratingType) {
      return res.status(400).json({
        success: false,
        message: 'rideId, score, and ratingType are required',
      });
    }

    // Validate score range
    if (score < 1 || score > 5) {
      return res.status(400).json({
        success: false,
        message: 'Score must be between 1 and 5',
      });
    }

    // Validate rating type
    const validTypes = ['passenger_to_driver', 'driver_to_passenger'];
    if (!validTypes.includes(ratingType)) {
      return res.status(400).json({
        success: false,
        message: `ratingType must be one of: ${validTypes.join(', ')}`,
      });
    }

    // Verify ride exists and is completed
    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({ success: false, message: 'Ride not found' });
    }
    if (ride.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Can only rate completed rides',
      });
    }

    // Determine reviewee based on rating type
    let revieweeId;
    if (ratingType === 'passenger_to_driver') {
      if (!ride.passenger.equals(reviewerId)) {
        return res.status(403).json({
          success: false,
          message: 'Only the passenger can submit a passenger_to_driver rating',
        });
      }
      revieweeId = ride.driver;
    } else {
      if (!ride.driver.equals(reviewerId)) {
        return res.status(403).json({
          success: false,
          message: 'Only the driver can submit a driver_to_passenger rating',
        });
      }
      revieweeId = ride.passenger;
    }

    // Prevent duplicate ratings
    const existing = await Rating.findOne({
      ride: rideId,
      reviewer: reviewerId,
      rating_type: ratingType,
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You have already rated this ride',
      });
    }

    // Create the rating
    const rating = await Rating.create({
      ride: rideId,
      reviewer: reviewerId,
      reviewee: revieweeId,
      score,
      comment: comment?.trim() || '',
      rating_type: ratingType,
    });

    res.status(201).json({
      success: true,
      message: 'Rating submitted',
      rating,
    });
  } catch (error) {
    console.error('[ratingController] createRating error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/ratings/:userId — Fetch ratings with breakdown ─────────────────
exports.getRatingsForUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 50);
    const skip = (page - 1) * limit;

    // Aggregation: average and star breakdown
    const [stats] = await Rating.aggregate([
      { $match: { reviewee: require('mongoose').Types.ObjectId.createFromHexString(userId) } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$score' },
          totalRatings: { $sum: 1 },
          star5: { $sum: { $cond: [{ $eq: ['$score', 5] }, 1, 0] } },
          star4: { $sum: { $cond: [{ $eq: ['$score', 4] }, 1, 0] } },
          star3: { $sum: { $cond: [{ $eq: ['$score', 3] }, 1, 0] } },
          star2: { $sum: { $cond: [{ $eq: ['$score', 2] }, 1, 0] } },
          star1: { $sum: { $cond: [{ $eq: ['$score', 1] }, 1, 0] } },
        },
      },
    ]);

    // Fetch paginated reviews
    const [reviews, total] = await Promise.all([
      Rating.find({ reviewee: userId })
        .populate('reviewer', 'name profilePhoto')
        .populate('ride', 'pickup_address dropoff_address')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Rating.countDocuments({ reviewee: userId }),
    ]);

    res.status(200).json({
      success: true,
      stats: {
        averageRating: stats ? parseFloat(stats.averageRating.toFixed(2)) : 5.0,
        totalRatings: stats?.totalRatings ?? 0,
        breakdown: {
          5: stats?.star5 ?? 0,
          4: stats?.star4 ?? 0,
          3: stats?.star3 ?? 0,
          2: stats?.star2 ?? 0,
          1: stats?.star1 ?? 0,
        },
      },
      reviews,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('[ratingController] getRatingsForUser error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};
