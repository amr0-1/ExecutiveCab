// ═══════════════════════════════════════════════════════════════════════════
//  useDriverStore.js — Zustand Store for Driver Portal
//
//  Manages incoming ride requests, active ride state, and socket event
//  hydration for the driver dashboard. All state updates use Zustand's
//  functional set() pattern to prevent stale closures.
//
//  CRITICAL FIX: Listeners auto-initialize independently of React's mount
//  cycle to prevent race conditions dropping the incoming ride payload.
// ═══════════════════════════════════════════════════════════════════════════

import { create } from 'zustand';
import socketService from '../services/socketService';

// ─── Deduplication & Initialization Guards ─────────────────────────────────
let lastRideRequestId = null;
let socketInitialized = false;

function initializeSocketListeners(set, get) {
  if (socketInitialized) return;
  socketInitialized = true;

  console.log('[useDriverStore] Initializing socket listeners (Auto-Boot)');

  // ── ride:new-request ─────────────────────────────────────────────────
  socketService.onNewRideRequest((payload) => {
    const rideId = payload?.rideId ?? payload?.id;

    // Deduplicate identical payloads
    if (rideId && rideId === lastRideRequestId) {
      console.log('[useDriverStore] Ignoring duplicate ride:new-request for', rideId);
      return;
    }
    lastRideRequestId = rideId;

    // Don't show if driver already has an active ride
    const currentState = get();
    if (currentState.activeRide) {
      console.log('[useDriverStore] Ignoring ride request — already have active ride');
      return;
    }

    console.log('[useDriverStore] 🚨 NEW RIDE REQUEST CAUGHT:', rideId);

    // Safely extract passenger with optional chaining + fallbacks
    const passenger = payload?.passenger || {};

    set((state) => ({
      ...state,
      incomingRequest: {
        rideId: rideId || null,
        passengerName: passenger?.name || 'Guest',
        passengerPhone: passenger?.phone || '',
        passengerProfilePhoto: passenger?.profilePhoto || null,
        pickup_address: payload?.pickup_address || 'Pickup Location',
        dropoff_address: payload?.dropoff_address || 'Destination',
        distance_meters: payload?.distance_meters || 0,
        estimated_duration_mins: payload?.estimated_duration_mins || 0,
        estimatedFare: payload?.estimatedFare || 0,
        tier: payload?.tier || 'Economy',
        pickup: payload?.pickup || null,
        dropoff: payload?.dropoff || null,
      },
      ridePhase: 'incoming',
    }));
  });

  // ── ride:cancelled — passenger cancelled the ride ────────────────────
  socketService.onRideCancelled((payload) => {
    console.log('[useDriverStore] Ride cancelled by passenger:', payload);
    set((state) => ({
      ...state,
      activeRide: null,
      incomingRequest: null,
      ridePhase: 'idle',
    }));
  });

  // ── ride:status-change — status updates from backend ─────────────────
  socketService.onRideStatusChange((payload) => {
    console.log('[useDriverStore] Ride status change:', payload);

    if (payload?.status === 'cancelled') {
      set((state) => ({
        ...state,
        activeRide: null,
        incomingRequest: null,
        ridePhase: 'idle',
      }));
    }
  });
}

// ═══════════════════════════════════════════════════════════════════════════
//  ZUSTAND STORE
// ═══════════════════════════════════════════════════════════════════════════
const useDriverStore = create((set, get) => {
  // Auto-initialize immediately, decoupling from React components
  setTimeout(() => initializeSocketListeners(set, get), 0);

  return {
    // ── State ────────────────────────────────────────────────────────────
    incomingRequest: null,       
    activeRide: null,            
    completedTrip: null,         
    ridePhase: 'idle',           

    // ── Actions ────────────────────────────────────────────────────────────

    setActiveRide: (ride) => {
      set((state) => ({
        ...state,
        activeRide: ride,
        incomingRequest: null,
        ridePhase: ride ? 'active' : 'idle',
      }));
    },

    updateRideStatus: (newStatus) => {
      set((state) => {
        if (!state.activeRide) return state;
        return {
          ...state,
          activeRide: { ...state.activeRide, status: newStatus },
        };
      });
    },

    dismissRequest: () => {
      set((state) => ({
        ...state,
        incomingRequest: null,
        ridePhase: state.activeRide ? 'active' : 'idle',
      }));
    },

    setCompletedTrip: (trip) => {
      set((state) => ({
        ...state,
        completedTrip: trip,
        activeRide: null,
        ridePhase: trip ? 'completed' : 'idle',
      }));
    },

    clearCompletedTrip: () => {
      set((state) => ({
        ...state,
        completedTrip: null,
        ridePhase: 'idle',
      }));
    },

    reset: () => {
      lastRideRequestId = null;
      set({
        incomingRequest: null,
        activeRide: null,
        completedTrip: null,
        ridePhase: 'idle',
      });
    },
  };
});

export default useDriverStore;
