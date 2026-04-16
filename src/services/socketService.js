// ═══════════════════════════════════════════════════════════════════════════
//  socketService.js — Socket.io Client Singleton
//
//  Manages the real-time WebSocket connection to the ExecutiveCab backend.
//  Handles JWT authentication, ride room management, driver location
//  streaming, and ride status change events.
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
const listeners = new Set();

function notifyListeners(event, data) {
  listeners.forEach((l) => l(event, data));
}

// ─── Public API ──────────────────────────────────────────────────────────────

const socketService = {
  /**
   * Establish Socket.io connection with JWT auth.
   * No-ops if already connected or connecting.
   */
  connect() {
    if (socket?.connected || isConnecting) return;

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
      notifyListeners('connected', { id: socket.id });
    });

    socket.on('disconnect', (reason) => {
      console.log('[socketService] Disconnected:', reason);
      notifyListeners('disconnected', { reason });
    });

    socket.on('connect_error', (err) => {
      isConnecting = false;
      reconnectAttempts++;
      console.warn('[socketService] Connection error:', err.message);
      notifyListeners('error', { message: err.message });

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
    if (!socket?.connected || !rideId) return;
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
    if (!socket) return () => {};
    socket.on('driver:location', callback);
    return () => socket?.off('driver:location', callback);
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
    if (!socket) return () => {};
    socket.on('ride:status-change', callback);
    return () => socket?.off('ride:status-change', callback);
  },

  /**
   * Listen for new ride requests (driver-side).
   *
   * @param {(data: { rideId, pickup, tier, estimatedFare }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onNewRideRequest(callback) {
    if (!socket) return () => {};
    socket.on('ride:new-request', callback);
    return () => socket?.off('ride:new-request', callback);
  },

  /**
   * Listen for ride cancellation (driver-side).
   *
   * @param {(data: { rideId, reason }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onRideCancelled(callback) {
    if (!socket) return () => {};
    socket.on('ride:cancelled', callback);
    return () => socket?.off('ride:cancelled', callback);
  },

  // ── Connection State Listener ────────────────────────────────────────────

  /**
   * Subscribe to connection state changes.
   *
   * @param {(event: string, data: any) => void} listener
   * @returns {() => void} Unsubscribe function
   */
  onConnectionChange(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  // ── Ride Matching (passenger-side) ────────────────────────────────────────

  /**
   * Listen for the ride:matched event — triggered when a driver accepts.
   *
   * @param {(data: { rideId, driver, status, eta }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onRideMatched(callback) {
    if (!socket) return () => {};
    socket.on('ride:matched', callback);
    return () => socket?.off('ride:matched', callback);
  },

  /**
   * Listen for ride timeout warning — no drivers available after 60s.
   * Frontend should show a confirmation modal with countdown.
   *
   * @param {(data: { rideId, message, expiresAt }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onRideTimeoutWarning(callback) {
    if (!socket) return () => {};
    socket.on('ride:timeout-warning', callback);
    return () => socket?.off('ride:timeout-warning', callback);
  },

  /**
   * Listen for auto-canceled ride — timeout expired or user cancelled.
   * Frontend should clear state and return to Discovery phase.
   *
   * @param {(data: { rideId, reason, cancelledBy }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onRideAutoCanceled(callback) {
    if (!socket) return () => {};
    socket.on('ride:auto-canceled', callback);
    return () => socket?.off('ride:auto-canceled', callback);
  },

  // ── Chat Messages ─────────────────────────────────────────────────────────

  /**
   * Listen for incoming chat messages in a ride.
   *
   * @param {(data: { _id, ride, sender, text, createdAt }) => void} callback
   * @returns {() => void} Unsubscribe function
   */
  onMessageReceived(callback) {
    if (!socket) return () => {};
    socket.on('message:received', callback);
    return () => socket?.off('message:received', callback);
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
    if (!socket) return () => {};
    socket.on('drivers:nearby', callback);
    return () => socket?.off('drivers:nearby', callback);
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
    if (!socket) return () => {};
    socket.on('fleet:sync', callback);
    return () => socket?.off('fleet:sync', callback);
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
    if (!socket) return () => {};
    socket.on('notification:broadcast', callback);
    return () => socket?.off('notification:broadcast', callback);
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
    if (!socket) return () => {};
    socket.on('emergency:alert', callback);
    return () => socket?.off('emergency:alert', callback);
  },
};

export default socketService;
