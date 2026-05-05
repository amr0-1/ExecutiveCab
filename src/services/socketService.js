// ═══════════════════════════════════════════════════════════════════════════
//  socketService.js — Socket.io Client Singleton (Queued Initialization)
//
//  Manages the real-time WebSocket connection to the ExecutiveCab backend.
//  Handles JWT authentication, ride room management, driver location
//  streaming, and ride status change events.
//
//  KEY FEATURE: Initialization Queue
//  If a consumer calls onNewRideRequest() (or any listener method) BEFORE
//  the socket connects, the listener binding is pushed to a queue.
//  The queue is flushed the moment the socket's `connect` event fires.
//  This prevents the "silent deaf" race condition on mount.
//
//  Usage:
//    import socketService from '../services/socketService';
//    socketService.connect();
//    socketService.onDriverLocation((data) => { ... });
//    socketService.joinRide(rideId);
// ═══════════════════════════════════════════════════════════════════════════

import { io } from 'socket.io-client';

const TOKEN_KEY = 'executive_token';
const SERVER_URL = import.meta.env.VITE_SOCKET_URL || undefined;

// ─── Connection state ────────────────────────────────────────────────────────
let socket = null;
let isConnecting = false;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 10;
const connectionListeners = new Set();

// ─── Initialization Queue ────────────────────────────────────────────────────
// Queued listener bindings: [ { event, callback }, ... ]
// Flushed on socket `connect`. Prevents the silent-deaf race condition.
const pendingListenerQueue = [];
const pendingActionQueue = [];

function notifyConnectionListeners(event, data) {
  connectionListeners.forEach((l) => l(event, data));
}

/**
 * Safely bind a socket event listener.
 * If the socket isn't connected yet, queue the binding for flush on connect.
 * Returns an unsubscribe function in all cases.
 */
function safeOn(event, callback) {
  if (socket) {
    socket.on(event, callback);
  } else {
    pendingListenerQueue.push({ event, callback });
  }
  return () => {
    if (socket) {
      socket.off(event, callback);
    } else {
      // Remove from pending queue if socket hasn't connected yet
      const idx = pendingListenerQueue.findIndex(
        (q) => q.event === event && q.callback === callback
      );
      if (idx !== -1) pendingListenerQueue.splice(idx, 1);
    }
  };
}

/**
 * Flush all pending listener bindings onto the live socket.
 * Called exactly once per connection establishment.
 */
function flushPendingQueue() {
  if (!socket) return;

  // Flush listeners
  if (pendingListenerQueue.length > 0) {
    console.log(`[socketService] Flushing ${pendingListenerQueue.length} queued listener(s)`);
  }
  while (pendingListenerQueue.length > 0) {
    const { event, callback } = pendingListenerQueue.shift();
    socket.on(event, callback);
  }

  // Flush pending actions (like joining rooms)
  if (pendingActionQueue.length > 0) {
    console.log(`[socketService] Flushing ${pendingActionQueue.length} queued action(s)`);
  }
  while (pendingActionQueue.length > 0) {
    const action = pendingActionQueue.shift();
    action();
  }
}

// ─── Public API ──────────────────────────────────────────────────────────────

const socketService = {
  /**
   * Establish Socket.io connection with JWT auth.
   * No-ops if already connected or connecting.
   */
  connect() {
    // If a socket instance already exists (connected or attempting to reconnect), no-op.
    if (socket || isConnecting) return;

    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      console.warn('[socketService] No token found — skipping connection');
      return;
    }

    isConnecting = true;

    socket = io(SERVER_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      reconnectionAttempts: MAX_RECONNECT_ATTEMPTS,
    });

    socket.on('connect', () => {
      isConnecting = false;
      reconnectAttempts = 0;
      console.log('[socketService] Connected:', socket.id);

      // ── Flush queued listeners now that socket is live ──────────────────
      flushPendingQueue();

      notifyConnectionListeners('connected', { id: socket.id });
    });

    socket.on('disconnect', (reason) => {
      console.log('[socketService] Disconnected:', reason);
      notifyConnectionListeners('disconnected', { reason });
    });

    socket.on('connect_error', (err) => {
      isConnecting = false;
      reconnectAttempts++;
      console.warn('[socketService] Connection error:', err.message);
      notifyConnectionListeners('error', { message: err.message });

      if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
        console.error('[socketService] Max reconnect attempts reached');
        socket.disconnect();
      }
    });
  },

  /**
   * Disconnect and cleanup.
   */
  disconnect() {
    if (socket) {
      socket.disconnect();
      socket = null;
      isConnecting = false;
      reconnectAttempts = 0;
      console.log('[socketService] Disconnected (manual)');
    }
  },

  /**
   * Check if socket is currently connected.
   */
  get isConnected() {
    return socket?.connected ?? false;
  },

  /**
   * Get the raw socket instance (for advanced usage).
   */
  get socket() {
    return socket;
  },

  // ── Ride Room Management ─────────────────────────────────────────────────

  /**
   * Join a ride-specific room to receive updates.
   */
  joinRide(rideId) {
    if (!rideId) return;

    if (!socket?.connected) {
      // If not connected yet, queue the room join
      pendingActionQueue.push(() => {
        socket.emit('ride:join', rideId);
        console.log('[socketService] Queued join fired:', rideId);
      });
      return;
    }

    socket.emit('ride:join', rideId);
    console.log('[socketService] Joined ride room:', rideId);
  },

  /**
   * Leave a ride-specific room.
   */
  leaveRide(rideId) {
    if (!socket?.connected || !rideId) return;
    socket.emit('ride:leave', rideId);
    console.log('[socketService] Left ride room:', rideId);
  },

  // ── Driver Location ──────────────────────────────────────────────────────

  /**
   * Listen for driver location updates (passenger-side).
   * Called when a driver's GPS position changes during an active ride.
   *
   * @param {(data: { driverId, coordinates, heading, timestamp }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onDriverLocation(callback) {
    return safeOn('driver:location', callback);
  },

  /**
   * Emit driver location update (driver-side).
   * Called from the driver module to broadcast GPS position.
   *
   * @param {{ coordinates: [lng, lat], heading: number, rideId?: string }} data
   */
  emitDriverLocation(data) {
    if (!socket?.connected) return;
    socket.emit('driver:location-update', data);
  },

  // ── Ride Status Changes ──────────────────────────────────────────────────

  /**
   * Listen for ride status changes.
   *
   * @param {(data: { rideId, status, ... }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onRideStatusChange(callback) {
    return safeOn('ride:status-change', callback);
  },

  /**
   * Listen for new ride requests (driver-side).
   *
   * @param {(data: { rideId, pickup, tier, estimatedFare }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onNewRideRequest(callback) {
    return safeOn('ride:new-request', callback);
  },

  /**
   * Listen for ride cancellation (driver-side).
   *
   * @param {(data: { rideId, reason }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onRideCancelled(callback) {
    return safeOn('ride:cancelled', callback);
  },

  // ── Connection State Listener ────────────────────────────────────────────

  /**
   * Subscribe to connection state changes.
   *
   * @param {(event: string, data: any) => void} listener
   * @returns {() => void} Unsubscribe function
   */
  onConnectionChange(listener) {
    connectionListeners.add(listener);
    return () => connectionListeners.delete(listener);
  },

  // ── Ride Matching (passenger-side) ────────────────────────────────────────

  /**
   * Listen for the ride:matched event — triggered when a driver accepts.
   *
   * @param {(data: { rideId, driver, status, eta }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onRideMatched(callback) {
    return safeOn('ride:matched', callback);
  },

  /**
   * Listen for ride timeout warning — no drivers available after 60s.
   * Frontend should show a confirmation modal with countdown.
   *
   * @param {(data: { rideId, message, expiresAt }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onRideTimeoutWarning(callback) {
    return safeOn('ride:timeout-warning', callback);
  },

  /**
   * Listen for auto-canceled ride — timeout expired or user cancelled.
   * Frontend should clear state and return to Discovery phase.
   *
   * @param {(data: { rideId, reason, cancelledBy }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onRideAutoCanceled(callback) {
    return safeOn('ride:auto-canceled', callback);
  },

  // ── Chat Messages ─────────────────────────────────────────────────────────

  /**
   * Listen for incoming chat messages in a ride.
   *
   * @param {(data: { _id, ride, sender, text, createdAt }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onMessageReceived(callback) {
    return safeOn('message:received', callback);
  },

  // ── Passenger Radar (Pre-Match Discovery) ─────────────────────────────────

  /**
   * Emit pickup location to trigger nearby driver radar.
   * Server responds with a `drivers:nearby` event.
   *
   * @param {{ coordinates: [lng, lat], radius?: number }} data
   */
  emitPickupLocation(data) {
    if (!socket?.connected) return;
    socket.emit('passenger:set-pickup', data);
  },

  /**
   * Listen for nearby driver updates (passenger-side).
   * Triggered when the server finds drivers near the passenger's pickup.
   *
   * @param {(data: { drivers: Array, timestamp: number }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onNearbyDrivers(callback) {
    return safeOn('drivers:nearby', callback);
  },

  // ── Admin Fleet Sync ──────────────────────────────────────────────────────

  /**
   * Listen for fleet sync events (admin-side).
   * Includes initial fleet state + incremental status/location updates.
   *
   * @param {(data: { type, drivers?, driverId?, coordinates?, ... }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onFleetSync(callback) {
    return safeOn('fleet:sync', callback);
  },

  // ── Notification Broadcast ──────────────────────────────────────────────

  /**
   * Listen for broadcast notifications (all roles).
   * Fired when admin sends a broadcast via POST /api/admin/broadcast.
   *
   * @param {(data: { type, title, message, priority, timestamp, sentBy }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onNotificationBroadcast(callback) {
    return safeOn('notification:broadcast', callback);
  },

  // ── Emergency Alert ─────────────────────────────────────────────────────

  /**
   * Listen for SOS emergency alerts (admin-side).
   * Fired when a driver triggers POST /api/driver/sos.
   *
   * @param {(data: { driverId, driverName, location, rideId, ... }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onEmergencyAlert(callback) {
    return safeOn('emergency:alert', callback);
  },
};

export default socketService;