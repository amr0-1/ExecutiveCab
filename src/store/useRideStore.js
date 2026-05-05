// ═══════════════════════════════════════════════════════════════════════════
//  useRideStore.js — Zustand Store (Bulletproof Functional Updates)
//
//  CRITICAL FIXES APPLIED: 
//  1. Catch-all Phase Mapping: Prevents unrecognized backend statuses from 
//     resetting the UI to 'idle'.
//  2. Aggressive ID Resolution: Ensures socket rooms are always joined.
//  3. Status Sync: onRideStatusChange strictly enforces 'matched' phase.
// ═══════════════════════════════════════════════════════════════════════════

import { create } from 'zustand';
import { clearUser } from '../utils/devAuth';
import socketService from '../services/socketService';

const TOKEN_KEY = 'executive_token';

export const VEHICLE_TIERS = [
  { id: 'economy', tier: 'Economy', label: 'ECONOMY', sublabel: 'Hatchback · Up to 3', icon: '🚗', name: 'Economy Hatchback', capacity: 3 },
  { id: 'executive', tier: 'Executive', label: 'EXECUTIVE', sublabel: 'Sedan · Up to 4', icon: '🚙', name: 'Executive Sedan', capacity: 4 },
  { id: 'luxury-suv', tier: 'Luxury SUV', label: 'LUXURY SUV', sublabel: 'Full-size SUV · Up to 6', icon: '🚘', name: 'Luxury SUV', capacity: 6 },
];

function authHeaders() {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function handle401(res) {
  if (res.status === 401) clearUser();
}

// ─── Socket listener initialization flag ──────────────────────────────────
let socketInitialized = false;

function initializeSocketListeners(set, get) {
  if (socketInitialized) return;
  socketInitialized = true;

  console.log('[useRideStore] Initializing socket listeners (Zustand FUNCTIONAL UPDATES)');

  // ── RECONNECTION ROOM RESTORE ──────────────────────────────────────────────
  socketService.onConnectionChange((event, payload) => {
    // If the socket reconnects, ensure we jump back into the active ride room
    if (payload?.id) {
      const currentState = get();
      const activeRideId = currentState.activeRide?._id || currentState.activeRide?.id;

      if (activeRideId) {
        console.log('[useRideStore] Socket connected/reconnected! Restoring room:', activeRideId);
        socketService.joinRide(activeRideId);
      }
    }
  });

  // ── RIDE MATCHED ──────────────────────────────────────────────────────────
  socketService.onRideMatched((data) => {
    console.log('🚨 [useRideStore] ride:matched received:', JSON.stringify(data, null, 2));

    set((state) => {
      const rawRideId = data?.rideId || data?._id || data?.id || data?.ride?._id;
      const dataId = rawRideId?.toString();
      
      if (!dataId || dataId === 'pending' || dataId === 'undefined' || dataId === 'null') {
        console.warn('[useRideStore] IDEMPOTENCY: Invalid rideId:', dataId);
        return state;
      }

      const driver = data?.driver || {};
      const vehicle = driver?.vehicle || {};
      const profile = driver?.driver_profile || {};

      const hydratedRide = {
        ...state.activeRide,
        ...(data.ride || {}),
        _id: dataId,
        status: data?.status || 'accepted',
        driver: driver?._id || driver?.id || null,
      };

      const hydratedDriver = {
        id: driver?._id || driver?.id || null,
        name: driver?.name || 'Driver',
        surname: driver?.surname || '',
        phone: driver?.phone || '',
        profilePhoto: driver?.profilePhoto || null,
        vehicle: {
          make: vehicle?.make || '',
          model: vehicle?.model || '',
          license_plate: vehicle?.license_plate || '—',
        },
        rating: typeof driver?.rating === 'number' ? driver.rating : typeof profile?.average_rating === 'number' ? profile.average_rating : 5.0,
        totalTrips: driver?.totalTrips ?? profile?.total_trips ?? 0,
        eta: typeof data?.eta === 'number' ? data.eta : 5,
      };

      return {
        ...state,
        activeRide: hydratedRide,
        matchedDriver: hydratedDriver,
        ridePhase: 'matched', // FORCE UI to matched screen
      };
    });
  });

  // ── RIDE STATUS CHANGE ────────────────────────────────────────────────────
  socketService.onRideStatusChange((data) => {
    console.log('🚨 [useRideStore] STATUS UPDATE RECEIVED:', JSON.stringify(data, null, 2));

    set((state) => {
      const rawRideId = data?.rideId || data?._id || data?.id || data?.ride?._id;
      const dataId = rawRideId?.toString();
      const newStatus = data?.status;

      if (!dataId || dataId === 'pending' || dataId === 'undefined') return state;

      const statusTag = { rideId: dataId, status: newStatus };

      if (['cancelled', 'canceled'].includes(newStatus)) {
        return { ...state, activeRide: null, matchedDriver: null, driverLocation: null, ridePhase: 'idle', showRating: false, isSimulatingRide: false, _lastStatusUpdate: statusTag };
      }

      const updatedRide = state.activeRide
        ? { ...state.activeRide, _id: dataId || state.activeRide._id, status: newStatus, final_fare: data.final_fare ?? state.activeRide.final_fare }
        : { _id: dataId, status: newStatus, final_fare: data.final_fare };

      if (['completed', 'finished'].includes(newStatus)) {
        return { ...state, activeRide: updatedRide, ridePhase: 'completed', showRating: true, isSimulatingRide: false, _lastStatusUpdate: statusTag };
      }

      // FIX: If status is accepted, ENSURE it goes to matched, not active or idle.
      if (['accepted', 'driver_assigned'].includes(newStatus)) {
         return { ...state, activeRide: updatedRide, ridePhase: 'matched', _lastStatusUpdate: statusTag };
      }

      // CATCH-ALL: For any other status (en_route, arrived, etc), keep it active. 
      // NEVER let it fall to 'idle' here.
      return { ...state, activeRide: updatedRide, ridePhase: 'active', _lastStatusUpdate: statusTag };
    });
  });

  // ── DRIVER LOCATION ───────────────────────────────────────────────────────
  let lastLocationUpdate = 0;
  socketService.onDriverLocation((data) => {
    // 🚨 CIRCUIT BREAKER: Drop live socket locations if simulating
    const state = get();
    if (state.isSimulatingRide) {
      return;
    }

    if (!data?.coordinates) return;
    const now = Date.now();
    if (now - lastLocationUpdate < 1000) return;
    lastLocationUpdate = now;
    set((s) => ({ ...s, driverLocation: data.coordinates }));
  });

  // ── RIDE AUTO-CANCELED ────────────────────────────────────────────────────
  socketService.onRideAutoCanceled(() => {
    set((state) => ({ ...state, activeRide: null, matchedDriver: null, driverLocation: null, ridePhase: 'idle', showRating: false, isSimulatingRide: false }));
  });
}

// ═══════════════════════════════════════════════════════════════════════════
//  ZUSTAND STORE
// ═══════════════════════════════════════════════════════════════════════════
const useRideStore = create((set, get) => {
  setTimeout(() => initializeSocketListeners(set, get), 0);

  return {
    activeRide: null,
    estimates: null,
    bookingLocations: { pickup: null, destination: null },
    rideHistory: [],
    pagination: null,
    loading: false,
    error: null,
    matchedDriver: null,
    driverLocation: null,
    showRating: false,
    ridePhase: 'idle',
    _lastStatusUpdate: null,
    isSimulatingRide: true, // Flag to control frontend simulation — blocks live GPS until ride completes

    getFareEstimate: async (pickupCoords, dropoffCoords) => {
      set((s) => ({ ...s, loading: true, error: null }));
      try {
        const params = new URLSearchParams({ pickup_lng: pickupCoords[0], pickup_lat: pickupCoords[1], dropoff_lng: dropoffCoords[0], dropoff_lat: dropoffCoords[1] });
        const res = await fetch(`/api/rides/estimate?${params}`, { headers: authHeaders() });
        handle401(res);
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Failed to get fare estimate');

        const enrichedEstimates = json.estimates.map((est) => {
          const tierData = VEHICLE_TIERS.find((t) => t.tier === est.tier) || {};
          return { ...tierData, ...est, price: `₹${est.fare}`, eta: `${est.eta_minutes} mins`, distanceKm: json.distance_km };
        });

        const estimatesData = { distance_km: json.distance_km, estimated_duration_mins: json.estimated_duration_mins, estimates: enrichedEstimates, route_geometry: json.route_geometry, surge_multiplier: json.surge_multiplier || 1.0 };
        set((s) => ({ ...s, estimates: estimatesData, loading: false }));
        return estimatesData;
      } catch (err) {
        set((s) => ({ ...s, error: err.message, loading: false }));
        throw err;
      }
    },

    requestRide: async (data) => {
      set((s) => ({ ...s, loading: true, error: null }));
      try {
        const res = await fetch('/api/rides', { method: 'POST', headers: authHeaders(), body: JSON.stringify(data) });
        handle401(res);
        const json = await res.json();

        if (res.status === 409) {
          const conflictError = new Error(json.message || 'Active ride already exists');
          conflictError.isConflict = true;
          conflictError.activeRideId = json.activeRide || null;
          set((s) => ({ ...s, loading: false }));
          throw conflictError;
        }
        if (!res.ok) throw new Error(json.message || 'Failed to request ride');

        const ride = json.ride;
        set((s) => ({ ...s, activeRide: ride, loading: false, ridePhase: 'searching' }));
        
        // FIX: Aggressive ID resolution to guarantee socket room join
        const rideIdToJoin = ride?._id || ride?.id || ride?.rideId;
        if (rideIdToJoin) socketService.joinRide(rideIdToJoin);
        
        return ride;
      } catch (err) {
        set((s) => ({ ...s, error: err.message, loading: false }));
        throw err;
      }
    },

    fetchActiveRide: async () => {
      set((s) => ({ ...s, loading: true, error: null }));

      try {
        const res = await fetch('/api/rides/active', { headers: authHeaders() });
        handle401(res);

        if (res.status === 404 || (res.status === 200 && !res.ride)) {
          // 🚨 STALE 404 GUARD: Prevent race conditions
          // If we are actively searching for a ride we JUST requested,
          // do not let a delayed 404 wipe the UI back to idle.
          const currentState = get();
          if (currentState.ridePhase === 'searching' && currentState.activeRide) {
            console.warn('[useRideStore] Ignored stale 404 because ride is currently searching.');
            set((s) => ({ ...s, loading: false }));
            return null;
          }

          set((s) => ({ ...s, activeRide: null, ridePhase: 'idle', loading: false }));
          return null;
        }

        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Failed to fetch active ride');

        const ride = json.ride;
        
        // FIX: Bulletproof status mapper. It will NEVER default to 'idle' if a ride exists.
        let mappedPhase = 'active'; // Default to active to prevent UI crash
        if (ride) {
          const s = ride.status;
          if (['pending', 'searching'].includes(s)) mappedPhase = 'searching';
          else if (['accepted', 'driver_assigned'].includes(s)) mappedPhase = 'matched';
          else if (['completed', 'finished'].includes(s)) mappedPhase = 'completed';
          else if (['cancelled', 'canceled'].includes(s)) mappedPhase = 'idle';
          else mappedPhase = 'active'; // Catch-all for en_route, arrived, in_progress
        } else {
          mappedPhase = 'idle';
        }

        set((s) => ({ ...s, activeRide: ride, ridePhase: mappedPhase, loading: false }));

        const rideIdToJoin = ride?._id || ride?.id || ride?.rideId;
        if (rideIdToJoin) socketService.joinRide(rideIdToJoin);
        
        return ride;
      } catch (err) {
        set((s) => ({ ...s, error: err.message, loading: false }));
        throw err;
      }
    },

    cancelRide: async (rideId, reason) => {
      set((s) => ({ ...s, loading: true, error: null }));
      try {
        const res = await fetch(`/api/rides/${rideId}/cancel`, { method: 'PATCH', headers: authHeaders(), body: JSON.stringify({ reason }) });
        handle401(res);
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Failed to cancel ride');

        socketService.leaveRide(rideId);
        set((s) => ({ ...s, activeRide: null, matchedDriver: null, driverLocation: null, showRating: false, ridePhase: 'idle', loading: false }));
        return json.ride;
      } catch (err) {
        set((s) => ({ ...s, error: err.message, loading: false }));
        throw err;
      }
    },

    fetchRideHistory: async (page = 1, limit = 10) => {
      set((s) => ({ ...s, loading: true, error: null }));
      try {
        const params = new URLSearchParams({ page, limit });
        const res = await fetch(`/api/rides/history?${params}`, { headers: authHeaders() });
        handle401(res);
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Failed to fetch ride history');
        set((s) => ({ ...s, rideHistory: json.rides, pagination: json.pagination, loading: false }));
        return json;
      } catch (err) {
        set((s) => ({ ...s, error: err.message, loading: false }));
        throw err;
      }
    },

    submitRideRating: async (rideId, score, comment) => {
      set((s) => ({ ...s, loading: true, error: null }));
      try {
        const res = await fetch(`/api/rides/${rideId}/rate`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ score, comment }) });
        handle401(res);
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Failed to submit rating');
        set((s) => ({ ...s, activeRide: null, matchedDriver: null, driverLocation: null, showRating: false, ridePhase: 'idle', loading: false }));
        return json;
      } catch (err) {
        set((s) => ({ ...s, error: err.message, loading: false }));
        throw err;
      }
    },

    setBookingLocation: (slot, location) => {
      if (!slot || !location?.coordinates) return;
      const key = slot === 'destination' ? 'destination' : 'pickup';
      set((s) => ({ ...s, bookingLocations: { ...s.bookingLocations, [key]: { address: location.address || '', coordinates: [...location.coordinates] } } }));
    },

    clearBookingLocations: () => set((s) => ({ ...s, bookingLocations: { pickup: null, destination: null } })),

    clearRideState: () => {
      const ride = get().activeRide;
      if (ride?._id) socketService.leaveRide(ride._id);
      set({ activeRide: null, estimates: null, bookingLocations: { pickup: null, destination: null }, rideHistory: [], pagination: null, loading: false, error: null, matchedDriver: null, driverLocation: null, showRating: false, ridePhase: 'idle', _lastStatusUpdate: null, isSimulatingRide: false });
    },

    setShowRating: (show) => set((s) => ({ ...s, showRating: show })),
    setRidePhase: (phase) => set((s) => ({ ...s, ridePhase: phase })),
    setSimulatingRide: (val) => set((s) => ({ ...s, isSimulatingRide: !!val })),
    setActiveRide: (ride) => set((s) => ({ ...s, activeRide: ride })),

    setMatchedDriver: (driverData) => {
      const driver = driverData?.driver || {};
      const vehicle = driver?.vehicle || {};
      const profile = driver?.driver_profile || {};

      set((s) => ({
        ...s,
        matchedDriver: {
          id: driver?._id || driver?.id || null,
          name: driver?.name || 'Driver',
          surname: driver?.surname || '',
          phone: driver?.phone || '',
          vehicle: { make: vehicle?.make || '', model: vehicle?.model || '', license_plate: vehicle?.license_plate || '—' },
          rating: typeof profile?.average_rating === 'number' ? profile.average_rating : typeof driver?.rating === 'number' ? driver.rating : 5.0,
          eta: typeof driverData?.eta === 'number' ? driverData.eta : 5,
        },
      }));
    },

    clearMatchedDriver: () => set((s) => ({ ...s, matchedDriver: null })),
  };
});

export default useRideStore;

export const rideActions = {
  getFareEstimate: (...args) => useRideStore.getState().getFareEstimate(...args),
  requestRide: (...args) => useRideStore.getState().requestRide(...args),
  fetchActiveRide: (...args) => useRideStore.getState().fetchActiveRide(...args),
  cancelRide: (...args) => useRideStore.getState().cancelRide(...args),
  fetchRideHistory: (...args) => useRideStore.getState().fetchRideHistory(...args),
  submitRideRating: (...args) => useRideStore.getState().submitRideRating(...args),
  setActiveRide: (...args) => useRideStore.getState().setActiveRide(...args),
  setMatchedDriver: (...args) => useRideStore.getState().setMatchedDriver(...args),
  clearMatchedDriver: () => useRideStore.getState().clearMatchedDriver(),
  setBookingLocation: (...args) => useRideStore.getState().setBookingLocation(...args),
  clearBookingLocations: () => useRideStore.getState().clearBookingLocations(),
  clearRideState: () => useRideStore.getState().clearRideState(),
  setShowRating: (...args) => useRideStore.getState().setShowRating(...args),
  setRidePhase: (...args) => useRideStore.getState().setRidePhase(...args),
  setSimulatingRide: (...args) => useRideStore.getState().setSimulatingRide(...args),
  getState: () => useRideStore.getState(),
};