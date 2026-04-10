const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");
const cors = require("cors");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const connectDB = require("./config/db");
const User = require("./models/User");
const { isBlacklisted } = require("./middleware/tokenBlacklist");

// Connect to MongoDB
connectDB();

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Serve static files from uploads folder
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const adminRoutes = require('./routes/adminRoutes');
const rideRoutes = require('./routes/rideRoutes');
const driverRoutes = require('./routes/driverRoutes');
const chatRoutes = require('./routes/chatRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/rides', rideRoutes);
app.use('/api/driver', driverRoutes);
app.use('/api/chat', chatRoutes);

// HTTP server + Socket.IO
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// Test route
app.get("/", (_req, res) => {
  res.send("Executive Backend API is running.");
});

// ─── Socket.IO JWT Authentication Middleware ─────────────────────────────────
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];

    if (!token) {
      return next(new Error('Authentication required'));
    }

    if (isBlacklisted(token)) {
      return next(new Error('Session expired'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return next(new Error('User not found'));
    }

    // Attach user to socket
    socket.user = user;
    socket.userId = user._id.toString();
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new Error('Token expired'));
    }
    return next(new Error('Invalid token'));
  }
});

// ─── Socket.IO Connection Handler ────────────────────────────────────────────
io.on("connection", (socket) => {
  console.log(`Client connected: ${socket.id} (User: ${socket.user?.name || 'Unknown'})`);

  // ── Join user-specific room for targeted events ────────────────────────────
  socket.join(`user:${socket.userId}`);

  // ── Join role-based room ───────────────────────────────────────────────────
  if (socket.user?.role === 'driver') {
    socket.join('drivers');
    socket.join(`driver:${socket.userId}`);
  } else if (socket.user?.role === 'passenger') {
    socket.join('passengers');
  } else if (socket.user?.role === 'admin' || socket.user?.role === 'super_admin') {
    socket.join('admins');
  }

  // ── Join ride room when passenger/driver is tracking a ride ────────────────
  socket.on('ride:join', (rideId) => {
    socket.join(`ride:${rideId}`);
    console.log(`${socket.user?.name} joined ride room: ${rideId}`);
  });

  socket.on('ride:leave', (rideId) => {
    socket.leave(`ride:${rideId}`);
    console.log(`${socket.user?.name} left ride room: ${rideId}`);
  });

  // ── Driver location updates ────────────────────────────────────────────────
  socket.on('driver:location-update', async (data) => {
    if (socket.user?.role !== 'driver') return;

    const { coordinates, heading } = data;

    // Update driver's location in database
    try {
      await User.findByIdAndUpdate(socket.userId, {
        current_location: {
          type: 'Point',
          coordinates,
        },
      });

      // Broadcast to relevant ride rooms and admin
      if (data.rideId) {
        io.to(`ride:${data.rideId}`).emit('driver:location', {
          driverId: socket.userId,
          coordinates,
          heading,
          timestamp: Date.now(),
        });
      }

      // Broadcast to admin fleet map
      io.to('admins').emit('fleet:driver-location', {
        driverId: socket.userId,
        coordinates,
        heading,
        isOnline: socket.user.driver_profile?.is_online,
        isAvailable: socket.user.driver_profile?.is_available,
        timestamp: Date.now(),
      });
    } catch (error) {
      console.error('Error updating driver location:', error.message);
    }
  });

  // ── Disconnect handler ─────────────────────────────────────────────────────
  socket.on("disconnect", () => {
    console.log(`Client disconnected: ${socket.id} (User: ${socket.user?.name || 'Unknown'})`);
  });
});

// Make io accessible to route handlers
app.set("io", io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
