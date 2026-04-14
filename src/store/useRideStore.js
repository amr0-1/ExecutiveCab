// ═══════════════════════════════════════════════════════════════════════════
//  useRideStore.js — Ride state management
//
//  Uses React 19's useSyncExternalStore for a Zustand-like API surface
//  without any new npm packages. Manages active ride state, fare estimates,
//  and ride history with real-time updates via subscription.
// ═══════════════════════════════════════════════════════════════════════════

import { useSyncExternalStore } from 'react';
import { clearUser } from '../utils/devAuth';

const TOKEN_KEY = 'executive_token';

// ─── Vehicle tier definitions (replaces mockData.js VEHICLE_TIERS) ──────────
export const VEHICLE_TIERS = [
  {
    id:        'economy',
    tier:      'Economy',
    label:     'ECONOMY',
    sublabel:  'Hatchback \u00B7 Up to 3',
    icon:      '\uD83D\uDE97',
    name:      'Economy Hatchback',
    capacity:  3,
  },
  {
    id:        'executive',
    tier:      'Executive',
    label:     'EXECUTIVE',
    sublabel:  'Sedan \u00B7 Up to 4',
    icon:      '\uD83D\uDE99',
    name:      'Executive Sedan',
    capacity:  4,
  },
  {
    id:        'luxury-suv',
    tier:      'Luxury SUV',
    label:     'LUXURY SUV',
    sublabel:  'Full-size SUV \u00B7 Up to 6',
    icon:      '\uD83D\uDE90',
    name:      'Luxury SUV',
    capacity:  6,
  },
];

// ─── Module-level state ────────────────────────────────────────────────────
let state = {
  activeRide: null,
  estimates: null,      // { distance_km, estimated_duration_mins, estimates: [] }
  bookingLocations: {
    pickup: null,
    destination: null,
  },
  rideHistory: [],
  pagination: null,
  loading: false,
  error: null,
};

const listeners = new Set();

function setState(partial) {
  state = { ...state, ...partial };
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

// ─── Helpers ───────────────────────────────────────────────────────────────
function authHeaders() {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function handle401(res) {
  if (res.status === 401) {
    clearUser();
  }
}

/**
 * Store the latest map-selected booking location.
 * @param {'pickup' | 'destination'} slot
 * @param {{ address: string, coordinates: [number, number] }} location
 */
function setBookingLocation(slot, location) {
  if (!slot || !location?.coordinates) return;

  const key = slot === 'destination' ? 'destination' : 'pickup';
  setState({
    bookingLocations: {
      ...state.bookingLocations,
      [key]: {
        address: location.address || '',
        coordinates: [...location.coordinates],
      },
    },
  });
}

/**
 * Clear stored booking locations.
 */
function clearBookingLocations() {
  setState({
    bookingLocations: {
      pickup: null,
      destination: null,
    },
  });
}

// ─── Actions ───────────────────────────────────────────────────────────────

/**
 * Get fare estimates for all tiers based on pickup/dropoff coordinates
 */
async function getFareEstimate(pickupCoords, dropoffCoords) {
  setState({ loading: true, error: null });
  try {
    const params = new URLSearchParams({
      pickup_lng: pickupCoords[0],
      pickup_lat: pickupCoords[1],
      dropoff_lng: dropoffCoords[0],
      dropoff_lat: dropoffCoords[1],
    });

    const res = await fetch(`/api/rides/estimate?${params}`, {
      headers: authHeaders(),
    });
    handle401(res);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to get fare estimate');

    // Merge API estimates with local tier data
    const enrichedEstimates = json.estimates.map((est) => {
      const tierData = VEHICLE_TIERS.find((t) => t.tier === est.tier) || {};
      return {
        ...tierData,
        ...est,
        basePrice: est.fare,
        price: `\u20B9${est.fare}`,
        eta: `${est.eta_minutes} mins`,
        distanceKm: json.distance_km,
      };
    });

    const estimatesData = {
      distance_km: json.distance_km,
      estimated_duration_mins: json.estimated_duration_mins,
      estimates: enrichedEstimates,
    };

    setState({ estimates: estimatesData, loading: false });
    return estimatesData;
  } catch (err) {
    setState({ error: err.message, loading: false });
    throw err;
  }
}

/**
 * Request a new ride
 */
async function requestRide(data) {
  setState({ loading: true, error: null });
  try {
    const res = await fetch('/api/rides', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    handle401(res);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to request ride');

    setState({ activeRide: json.ride, loading: false });
    return json.ride;
  } catch (err) {
    setState({ error: err.message, loading: false });
    throw err;
  }
}

/**
 * Fetch current active ride
 */
async function fetchActiveRide() {
  setState({ loading: true, error: null });
  try {
    const res = await fetch('/api/rides/active', { headers: authHeaders() });
    handle401(res);

    // 404 means no active ride — not an error
    if (res.status === 404) {
      setState({ activeRide: null, loading: false });
      return null;
    }

    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch active ride');

    setState({ activeRide: json.ride, loading: false });
    return json.ride;
  } catch (err) {
    setState({ error: err.message, loading: false });
    throw err;
  }
}

/**
 * Cancel the current ride
 */
async function cancelRide(rideId, reason) {
  setState({ loading: true, error: null });
  try {
    const res = await fetch(`/api/rides/${rideId}/cancel`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ reason }),
    });
    handle401(res);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to cancel ride');

    setState({ activeRide: null, loading: false });
    return json.ride;
  } catch (err) {
    setState({ error: err.message, loading: false });
    throw err;
  }
}

/**
 * Fetch paginated ride history
 */
async function fetchRideHistory(page = 1, limit = 10) {
  setState({ loading: true, error: null });
  try {
    const params = new URLSearchParams({ page, limit });
    const res = await fetch(`/api/rides/history?${params}`, {
      headers: authHeaders(),
    });
    handle401(res);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch ride history');

    setState({
      rideHistory: json.rides,
      pagination: json.pagination,
      loading: false,
    });
    return json;
  } catch (err) {
    setState({ error: err.message, loading: false });
    throw err;
  }
}

/**
 * Update active ride from socket event
 */
function updateActiveRide(rideUpdate) {
  if (state.activeRide && state.activeRide._id === rideUpdate.rideId) {
    setState({
      activeRide: { ...state.activeRide, ...rideUpdate },
    });
  }
}

/**
 * Clear ride state (on logout, etc.)
 */
function clearRideState() {
  setState({
    activeRide: null,
    estimates: null,
    bookingLocations: {
      pickup: null,
      destination: null,
    },
    rideHistory: [],
    pagination: null,
    error: null,
  });
}

function setActiveRide(ride) {
  setState({ activeRide: ride });
}

// ─── Exported actions object ───────────────────────────────────────────────
export const rideActions = {
  getFareEstimate,
  requestRide,
  fetchActiveRide,
  cancelRide,
  fetchRideHistory,
  updateActiveRide,
  setActiveRide,
  setBookingLocation,
  clearBookingLocations,
  clearRideState,
  getState: getSnapshot,
};

// ─── React hook ────────────────────────────────────────────────────────────
export default function useRideStore() {
  const snap = useSyncExternalStore(subscribe, getSnapshot);
  return { ...snap, ...rideActions, VEHICLE_TIERS };
}
