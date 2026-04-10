const Message = require('../models/Message');
const Ride = require('../models/Ride');

// ─── POST /api/chat/:rideId — Send a message in a ride chat ──────────────────
exports.sendMessage = async (req, res) => {
  try {
    const { rideId } = req.params;
    const { text } = req.body;
    const senderId = req.user._id;

    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message text is required',
      });
    }

    // Verify the ride exists and the user is a participant
    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({ success: false, message: 'Ride not found' });
    }

    const isPassenger = ride.passenger.toString() === senderId.toString();
    const isDriver = ride.driver && ride.driver.toString() === senderId.toString();

    if (!isPassenger && !isDriver) {
      return res.status(403).json({
        success: false,
        message: 'You are not a participant of this ride',
      });
    }

    // Only allow chat for active rides
    if (['completed', 'cancelled'].includes(ride.status)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot send messages for completed or cancelled rides',
      });
    }

    // Create the message
    const message = await Message.create({
      ride: rideId,
      sender: senderId,
      text: text.trim(),
    });

    // Populate sender name for the socket event
    const populated = await Message.findById(message._id)
      .populate('sender', 'name profilePhoto role');

    // Emit via Socket.io for instant updates
    const io = req.app.get('io');
    if (io) {
      io.to(`ride:${rideId}`).emit('message:received', {
        _id: populated._id,
        ride: rideId,
        sender: {
          _id: populated.sender._id,
          name: populated.sender.name,
          profilePhoto: populated.sender.profilePhoto,
          role: populated.sender.role,
        },
        text: populated.text,
        createdAt: populated.createdAt,
      });
    }

    res.status(201).json({
      success: true,
      message: populated,
    });
  } catch (error) {
    console.error('[chatController] sendMessage error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/chat/:rideId — Fetch all messages for a ride ───────────────────
exports.getMessages = async (req, res) => {
  try {
    const { rideId } = req.params;
    const userId = req.user._id;

    // Verify the ride exists and the user is a participant
    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({ success: false, message: 'Ride not found' });
    }

    const isPassenger = ride.passenger.toString() === userId.toString();
    const isDriver = ride.driver && ride.driver.toString() === userId.toString();

    if (!isPassenger && !isDriver) {
      return res.status(403).json({
        success: false,
        message: 'You are not a participant of this ride',
      });
    }

    const messages = await Message.find({ ride: rideId })
      .populate('sender', 'name profilePhoto role')
      .sort({ createdAt: 1 });

    res.status(200).json({
      success: true,
      count: messages.length,
      messages,
    });
  } catch (error) {
    console.error('[chatController] getMessages error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};
