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
const ratingRoutes = require('./routes/ratingRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const complaintRoutes = require('./routes/complaintRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/rides', rideRoutes);
app.use('/api/driver', driverRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/complaints', complaintRoutes);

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

// ─── Per-socket location throttle tracking ───────────────────────────────────
const driverThrottles = new Map();
const LOCATION_THROTTLE_MS = 3000; // 3-second throttle

// ─── Passenger radar cache (10s TTL per socket) ──────────────────────────────
const passengerRadarCache = new Map();
const RADAR_CACHE_TTL_MS = 10000;

// ─── Driver disconnect grace period (HMR tolerance) ──────────────────────────
const DISCONNECT_GRACE_PERIOD_MS = 10000; // 10 seconds reconnection window
const driverDisconnectTimers = new Map();

// ─── Reference-counted driver sockets (prevents HMR ghost-offline) ────────────
// Maps driverId → number of active sockets. Driver only goes offline when count === 0.
const driverActiveSockets = new Map();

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
io.on("connection", async (socket) => {
  console.log(`[socket] Connected: ${socket.id} (User: ${socket.user?.name || 'Unknown'}, Role: ${socket.user?.role})`);

  // ── Reference-count: increment active sockets for this driver ─────────────────
  if (socket.user?.role === 'driver') {
    const prev = driverActiveSockets.get(socket.userId) || 0;
    driverActiveSockets.set(socket.userId, prev + 1);
    console.log(`[socket] Driver ${socket.user.name} socket count: ${prev + 1}`);
  }

  // ── Clear any pending disconnect timer (HMR/reconnect tolerance) ─────────────
  if (socket.user?.role === 'driver' && driverDisconnectTimers.has(socket.userId)) {
    const timerId = driverDisconnectTimers.get(socket.userId);
    clearTimeout(timerId);
    driverDisconnectTimers.delete(socket.userId);
    console.log(`[socket] Driver ${socket.user.name} reconnected within grace period — disconnect timer cleared`);
  }

  // ── Join user-specific room for targeted events ────────────────────────────
  socket.join(`user:${socket.userId}`);

  // ── Join role-based room ───────────────────────────────────────────────────
  if (socket.user?.role === 'driver') {
    socket.join('drivers');
    socket.join(`driver:${socket.userId}`);
    console.log(`[socket] Driver ${socket.user.name} joined rooms: drivers, driver:${socket.userId}`);
  } else if (socket.user?.role === 'passenger') {
    socket.join('passengers');
  } else if (socket.user?.role === 'admin' || socket.user?.role === 'super_admin') {
    socket.join('admins');

    // ── Initial fleet sync: send all online drivers to the admin ─────────────
    try {
      const onlineDrivers = await User.find({
        role: 'driver',
        'driver_profile.is_online': true,
      }).select('_id name current_location driver_profile');

      socket.emit('fleet:sync', {
        type: 'initial',
        drivers: onlineDrivers,
        timestamp: Date.now(),
      });
      console.log(`[socket] Sent fleet:sync (${onlineDrivers.length} drivers) to admin ${socket.user.name}`);
    } catch (err) {
      console.error('[socket] fleet:sync initial load failed:', err.message);
    }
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

  // ── Passenger Radar: Set pickup location & receive nearby drivers ──────────
  socket.on('passenger:set-pickup', async (data) => {
    if (socket.user?.role !== 'passenger') return;

    const { coordinates, radius } = data || {};
    if (!coordinates || !Array.isArray(coordinates) || coordinates.length !== 2) return;

    const [lng, lat] = coordinates;
    // Coordinate validation
    if (typeof lng !== 'number' || typeof lat !== 'number') return;
    if (lng < -180 || lng > 180 || lat < -90 || lat > 90) return;

    // Store pickup for re-query when drivers move
    socket.pickupLocation = coordinates;
    socket.radarRadius = Math.min(Math.max(parseInt(radius, 10) || 5000, 3000), 5000);

    // Cache check — avoid DB spam
    const cacheKey = socket.userId;
    const cached = passengerRadarCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < RADAR_CACHE_TTL_MS) {
      socket.emit('drivers:nearby', { drivers: cached.drivers, timestamp: cached.timestamp, cached: true });
      return;
    }

    try {
      const drivers = await User.find({
        role: 'driver',
        'driver_profile.is_online': true,
        'driver_profile.is_available': true,
        'driver_profile.account_status': 'approved',
        current_location: {
          $near: {
            $geometry: { type: 'Point', coordinates },
            $maxDistance: socket.radarRadius,
          },
        },
      }).select('_id name current_location driver_profile.vehicle').limit(10);

      const result = { drivers, timestamp: Date.now() };
      passengerRadarCache.set(cacheKey, result);

      // Emit to THIS passenger only
      socket.emit('drivers:nearby', result);
    } catch (err) {
      console.error('[socket] passenger:set-pickup query failed:', err.message);
    }
  });

  // ── Driver location updates ────────────────────────────────────────────────
  socket.on('driver:location-update', async (data) => {
    if (socket.user?.role !== 'driver') return;

    const { coordinates, heading } = data;

    // Coordinate validation
    if (!coordinates || !Array.isArray(coordinates) || coordinates.length !== 2) return;
    const [lng, lat] = coordinates;
    if (typeof lng !== 'number' || typeof lat !== 'number') return;
    if (lng < -180 || lng > 180 || lat < -90 || lat > 90) return;

    // ── Throttle: 3-second minimum interval ──────────────────────────────────
    const now = Date.now();
    const lastUpdate = driverThrottles.get(socket.userId) || 0;
    if (now - lastUpdate < LOCATION_THROTTLE_MS) return;
    driverThrottles.set(socket.userId, now);

    // ── DB write FIRST, then emit (guarantee persistence before broadcast) ───
    try {
      await User.findByIdAndUpdate(socket.userId, {
        current_location: {
          type: 'Point',
          coordinates,
        },
      });

      // Broadcast to relevant ride rooms
      if (data.rideId) {
        io.to(`ride:${data.rideId}`).emit('driver:location', {
          driverId: socket.userId,
          coordinates,
          heading,
          timestamp: now,
        });
      }

      // Unified fleet:sync to admin fleet map
      io.to('admins').emit('fleet:sync', {
        type: 'location',
        driverId: socket.userId,
        name: socket.user.name,
        coordinates,
        heading,
        isOnline: true,       // if broadcasting location, must be online
        isAvailable: true,    // fallback or assume true
        timestamp: now,
      });

      // ── Re-emit nearby drivers to passengers with active pickup in range ───
      const sockets = await io.in('passengers').fetchSockets();
      for (const pSocket of sockets) {
        if (!pSocket.pickupLocation) continue;

        // Simple distance check (cache TTL)
        const cached = passengerRadarCache.get(pSocket.userId);
        if (cached && now - cached.timestamp < RADAR_CACHE_TTL_MS) continue;

        // Actively re-query and emit
        try {
          const drivers = await User.find({
            role: 'driver',
            'driver_profile.is_online': true,
            'driver_profile.is_available': true,
            'driver_profile.account_status': 'approved',
            current_location: {
              $near: {
                $geometry: { type: 'Point', coordinates: pSocket.pickupLocation },
                $maxDistance: pSocket.radarRadius || 5000,
              },
            },
          }).select('_id name current_location driver_profile.vehicle').limit(10);

          const result = { drivers, timestamp: now };
          passengerRadarCache.set(pSocket.userId, result);
          pSocket.emit('drivers:nearby', result);
        } catch (err) {
          console.error('[socket] passenger re-query failed:', err.message);
        }
      }
    } catch (error) {
      // No emit on DB failure — Gap #9
      console.error('[socket] Error updating driver location:', error.message);
    }
  });

  // ── Disconnect handler (reference-counted + grace period) ───────────────────
  socket.on("disconnect", async () => {
    console.log(`[socket] Disconnected: ${socket.id} (User: ${socket.user?.name || 'Unknown'})`);

    // Clean up throttle tracking
    driverThrottles.delete(socket.userId);

    // Clean up radar cache for passengers
    passengerRadarCache.delete(socket.userId);

    // ── Driver disconnect: reference-counted with grace period ────────────────
    if (socket.user?.role === 'driver') {
      const driverId = socket.userId;
      const driverName = socket.user.name;

      // Decrement active socket count
      const currentCount = driverActiveSockets.get(driverId) || 1;
      const newCount = Math.max(0, currentCount - 1);
      driverActiveSockets.set(driverId, newCount);
      console.log(`[socket] Driver ${driverName} socket count after disconnect: ${newCount}`);

      // Only start offline timer if ALL sockets for this driver are gone
      if (newCount > 0) {
        console.log(`[socket] Driver ${driverName} still has ${newCount} active socket(s) — skipping offline timer`);
        return;
      }

      // Clear any existing timer first
      if (driverDisconnectTimers.has(driverId)) {
        clearTimeout(driverDisconnectTimers.get(driverId));
      }

      // Set a grace period timer before marking offline
      const timerId = setTimeout(async () => {
        console.log(`[socket] Grace period expired for driver ${driverName} — checking socket count`);
        driverDisconnectTimers.delete(driverId);

        // Final safety check: if sockets reconnected during grace period, abort
        const finalCount = driverActiveSockets.get(driverId) || 0;
        if (finalCount > 0) {
          console.log(`[socket] Driver ${driverName} reconnected (${finalCount} sockets) — aborting offline`);
          return;
        }

        // Clean up the counter entry
        driverActiveSockets.delete(driverId);

        try {
          await User.findByIdAndUpdate(driverId, {
            $set: {
              'driver_profile.is_online': false,
            },
            current_location: null,
          });

          io.to('admins').emit('fleet:sync', {
            type: 'status',
            driverId,
            name: driverName,
            isOnline: false,
            isAvailable: false,
            timestamp: Date.now(),
          });

          console.log(`[socket] Driver ${driverName} marked offline after grace period (ref-count confirmed 0)`);
        } catch (err) {
          console.error('[socket] Grace period offline update failed:', err.message);
        }
      }, DISCONNECT_GRACE_PERIOD_MS);

      driverDisconnectTimers.set(driverId, timerId);
      console.log(`[socket] Driver ${driverName} disconnect timer started (${DISCONNECT_GRACE_PERIOD_MS}ms grace period)`);
    }
  });
});

// Make io accessible to route handlers
app.set("io", io);

// ─── Heartbeat: Remove stale drivers (no update in 60s) ─────────────────────
setInterval(async () => {
  const staleThreshold = new Date(Date.now() - 60000);
  try {
    const staleDrivers = await User.find({
      role: 'driver',
      'driver_profile.is_online': true,
      updatedAt: { $lt: staleThreshold },
    }).select('_id name');

    for (const driver of staleDrivers) {
      await User.findByIdAndUpdate(driver._id, {
        $set: {
          'driver_profile.is_online': false,
          'driver_profile.is_available': false,
        },
        current_location: null,
      });

      io.to('admins').emit('fleet:sync', {
        type: 'status',
        driverId: driver._id.toString(),
        name: driver.name,
        isOnline: false,
        isAvailable: false,
        timestamp: Date.now(),
      });

      console.log(`[heartbeat] Stale driver ${driver.name} (${driver._id}) marked offline`);
    }
  } catch (err) {
    console.error('[heartbeat] Stale driver cleanup failed:', err.message);
  }
}, 30000); // Check every 30 seconds

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});