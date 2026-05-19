import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import DriverSidebar from './DriverSidebar';
import TodayStatsWidget from './TodayStatsWidget';
import DriverEarnings from './DriverEarnings';
import RideHistory from './RideHistory';
import DriverProfile from './DriverProfile';
import RideRequestSheet from '../ride/RideRequestSheet';
import ActiveNavigationUI from '../ride/ActiveNavigationUI';
import RideCompletionSheet from '../ride/RideCompletionSheet';
import DriverMap from '../map/DriverMap';
import DriverComplaintPanel from '../support/DriverComplaintPanel';
import socketService from '../../../services/socketService';
import useDriverStore from '../../../store/useDriverStore';
import { getUser } from '../../../utils/devAuth';
import './DriverDashboard.css';

const HEAVY_SPRING = { damping: 24, stiffness: 130, mass: 1.2 };
const TOKEN_KEY = 'executive_token';

function authHeaders() {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function bearingBetween([lng1, lat1], [lng2, lat2]) {
  const toRad = (v) => (v * Math.PI) / 180;
  const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

// ─── Sequential ride status labels ──────────────────────────────────────────
const STATUS_SEQUENCE = ['accepted', 'en_route_to_pickup', 'arrived', 'in_progress', 'completed'];
const STATUS_LABELS = {
  accepted: 'Start Navigation',
  en_route_to_pickup: 'Arrived at Pickup',
  arrived: 'Start Trip',
  in_progress: 'Complete Ride',
};

export default function DriverDashboard() {
  const [isOnline, setIsOnline] = useState(false);
  const [activeTab, setActiveTab] = useState('home');
  const [stats, setStats] = useState(null);
  const watchIdRef = useRef(null);
  const previousCoordsRef = useRef(null);
  const [driverLocation, setDriverLocation] = useState(null);
  const [toggleError, setToggleError] = useState(null);
  const [complaintOpen, setComplaintOpen] = useState(false);

  // ── Zustand driver store — centralized socket state ─────────────────────
  const {
    incomingRequest,
    activeRide,
    completedTrip,
    setActiveRide,
    updateRideStatus,
    dismissRequest,
    setCompletedTrip,
    clearCompletedTrip,
  } = useDriverStore();

  // ── Helper: push location with fallback ─────────────────────────────────────
  const pushLocationWithFallback = useCallback(() => {
    if (!navigator.geolocation) {
      const fallbackCoords = [70.793228, 22.303894];
      socketService.emitDriverLocation({
        coordinates: fallbackCoords,
        heading: 0,
        rideId: activeRide?._id || undefined,
        timestamp: Date.now(),
      });
      setDriverLocation(fallbackCoords);
      previousCoordsRef.current = fallbackCoords;
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = [position.coords.longitude, position.coords.latitude];
        socketService.emitDriverLocation({
          coordinates: coords,
          heading: position.coords.heading ?? 0,
          rideId: activeRide?._id || undefined,
          timestamp: Date.now(),
        });
        setDriverLocation(coords);
        previousCoordsRef.current = coords;
      },
      () => {
        const fallbackCoords = [70.793228, 22.303894];
        socketService.emitDriverLocation({
          coordinates: fallbackCoords,
          heading: 0,
          rideId: activeRide?._id || undefined,
          timestamp: Date.now(),
        });
        setDriverLocation(fallbackCoords);
        previousCoordsRef.current = fallbackCoords;
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );
  }, [activeRide]);

  // ── Fetch driver stats from API ────────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/driver/stats', { headers: authHeaders() });
      const json = await res.json();
      if (res.ok && json.success) {
        setStats({
          earnings: json.stats.todayEarnings,
          trips: json.stats.todayRides,
          hoursOnline: json.stats.hoursOnline,
          distanceKm: 0, // placeholder
          acceptRate: json.stats.acceptanceRate,
          avgRating: json.stats.averageRating,
        });
      }
    } catch (err) {
      console.error('[DriverDashboard] Failed to fetch stats:', err.message);
    }
  }, []);

  // ── Fetch active ride on mount ─────────────────────────────────────────────
  const fetchActiveRideFromAPI = useCallback(async () => {
    try {
      const res = await fetch('/api/driver/active-ride', { headers: authHeaders() });
      if (res.status === 404) return; // no active ride
      const json = await res.json();
      if (res.ok && json.success) {
        setActiveRide(json.ride);
      }
    } catch (err) {
      console.error('[DriverDashboard] Failed to fetch active ride:', err.message);
    }
  }, [setActiveRide]);

  // ── Accept ride handler ────────────────────────────────────────────────────
  const handleAcceptRide = useCallback(async (request) => {
    if (!request?.rideId) return;
    try {
      const res = await fetch(`/api/driver/ride/${request.rideId}/accept`, {
        method: 'PATCH',
        headers: authHeaders(),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setActiveRide(json.ride);
        setActiveTab('home');
      } else {
        console.error('[DriverDashboard] Accept failed:', json.message);
        dismissRequest();
      }
    } catch (err) {
      console.error('[DriverDashboard] Accept error:', err.message);
      dismissRequest();
    }
  }, [setActiveRide, dismissRequest]);

  // ── Update ride status handler (sequential state machine) ──────────────────
  const handleUpdateStatus = useCallback(async (status) => {
    if (!activeRide?._id) return;
    try {
      const res = await fetch(`/api/driver/ride/${activeRide._id}/status`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        if (status === 'completed') {
          // Show completion sheet
          setCompletedTrip({
            rideId: activeRide._id,
            passengerName: activeRide.passenger?.name || 'Passenger',
            distance: `${((activeRide.distance_meters || 0) / 1000).toFixed(1)} km`,
            duration: `${activeRide.estimated_duration_mins || 0} min`,
            baseFare: Math.round((activeRide.estimated_fare || 0) * 0.5),
            distanceCharge: Math.round((activeRide.estimated_fare || 0) * 0.35),
            timeCharge: Math.round((activeRide.estimated_fare || 0) * 0.10),
            platformFee: Math.round((activeRide.estimated_fare || 0) * 0.05),
            total: activeRide.estimated_fare || 0,
          });
          fetchStats(); // Refresh stats after completion
        } else {
          updateRideStatus(status);
        }
      }
    } catch (err) {
      console.error('[DriverDashboard] Status update error:', err.message);
    }
  }, [activeRide, updateRideStatus, setCompletedTrip, fetchStats]);

  // ── Rating submit handler ──────────────────────────────────────────────────
  const handleCompletionSubmit = useCallback(async ({ rating }) => {
    if (completedTrip?.rideId && rating > 0) {
      try {
        await fetch(`/api/rides/${completedTrip.rideId}/rate`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ score: rating, comment: '' }),
        });
      } catch (err) {
        console.error('[DriverDashboard] Rating error:', err.message);
      }
    }
    clearCompletedTrip();
  }, [completedTrip, clearCompletedTrip]);

  // ── Socket + lifecycle — initialize ONCE ───────────────────────────────────
  useEffect(() => {
    const user = getUser();
    if (user) {
      socketService.connect();
      setTimeout(() => {
        fetchStats();
        fetchActiveRideFromAPI();
      }, 0);
    }
  }, [fetchStats, fetchActiveRideFromAPI]);

  useEffect(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    return () => {
      socketService.disconnect();
    };
  }, []);

  const handleToggleOnline = useCallback(async (next) => {
    try {
      const res = await fetch('/api/driver/status', {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ is_online: next }),
      });
      const data = await res.json();
      if (!res.ok) {
        console.error('Failed to update online status:', data.message);
        setToggleError(data.message || 'Failed to update status');
        return;
      }
      setIsOnline(next);
      setToggleError(null);

      if (next) {
        pushLocationWithFallback();
      }
    } catch (err) {
      console.error('Network error updating status:', err);
      setToggleError('Network error. Please try again.');
    }
  }, [pushLocationWithFallback]);

  // ── Geolocation broadcasting ───────────────────────────────────────────────
  useEffect(() => {
    if (!navigator.geolocation) return undefined;

    if (!isOnline) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      previousCoordsRef.current = null;
      return undefined;
    }

    // Client-side throttle: emit at most once every 3 seconds
    const EMIT_INTERVAL_MS = 3000;
    let lastEmitTs = 0;

    const pushLocation = (position) => {
      const now = Date.now();
      if (now - lastEmitTs < EMIT_INTERVAL_MS) return; // throttled
      lastEmitTs = now;

      const coords = [position.coords.longitude, position.coords.latitude];
      const heading = previousCoordsRef.current
        ? bearingBetween(previousCoordsRef.current, coords)
        : position.coords.heading ?? 0;

      previousCoordsRef.current = coords;
      setDriverLocation(coords);
      socketService.emitDriverLocation({
        coordinates: coords,
        heading,
        rideId: activeRide?._id || undefined,
        timestamp: now,
      });
    };

    navigator.geolocation.getCurrentPosition(
      pushLocation,
      (error) => {
        console.warn('[DriverDashboard] initial location failed, using fallback (Rajkot):', error.message);
        pushLocation({ coords: { longitude: 70.793228, latitude: 22.303894, heading: 0 } });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 },
    );

    watchIdRef.current = navigator.geolocation.watchPosition(
      pushLocation,
      (error) => {
        console.warn('[DriverDashboard] location watch failed:', error.message);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 },
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [isOnline, activeRide]);

  // ── Determine if driver is navigating (has an active accepted+ ride) ───────
  const isNavigating = activeRide && ['accepted', 'en_route_to_pickup', 'arrived', 'in_progress'].includes(activeRide.status);

  // ── Determine next status action from the sequential state machine ─────────
  const getNextAction = () => {
    if (!activeRide) return null;
    const currentIdx = STATUS_SEQUENCE.indexOf(activeRide.status);
    if (currentIdx === -1 || currentIdx >= STATUS_SEQUENCE.length - 1) return null;
    const nextStatus = STATUS_SEQUENCE[currentIdx + 1];
    return {
      label: STATUS_LABELS[activeRide.status] || `Set ${nextStatus}`,
      status: nextStatus,
    };
  };

  const nextAction = getNextAction();

  // Fallback stats for display while loading
  const displayStats = stats || {
    earnings: 0,
    trips: 0,
    hoursOnline: 0,
    distanceKm: 0,
    acceptRate: 100,
    avgRating: 5.0,
  };

  return (
    <div className="dd">
      {/* ── Pane 1: Sidebar ── */}
      <DriverSidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isOnline={isOnline}
        onToggle={handleToggleOnline}
        driverName={getUser()?.name?.split(' ')[0] || 'Driver'}
      />

      {/* ── Pane 2: Scrollable Content Panel (450px) ── */}
      <div className="dd__content-pane">
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              key="home"
              className="dd__section"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ type: 'spring', ...HEAVY_SPRING }}
            >
              <TodayStatsWidget stats={displayStats} />

              {toggleError && (
                <div style={{
                  marginTop: '12px',
                  padding: '12px 16px',
                  background: 'rgba(220, 53, 69, 0.1)',
                  border: '1px solid rgba(220, 53, 69, 0.3)',
                  borderRadius: '8px',
                  color: '#dc3545',
                  fontSize: '13px',
                  fontFamily: "'Inter', sans-serif",
                }}>
                  {toggleError}
                </div>
              )}

              {/* Active ride status action button — sequential state machine */}
              {nextAction && (
                <motion.button
                  style={{
                    width: '100%',
                    padding: '14px 20px',
                    marginTop: '16px',
                    borderRadius: '10px',
                    border: '1px solid rgba(200,191,176,0.2)',
                    background: 'linear-gradient(135deg, rgba(200,191,176,0.12), rgba(200,191,176,0.06))',
                    color: 'rgba(200,191,176,0.9)',
                    fontFamily: "'Inter', sans-serif",
                    fontSize: '13px',
                    fontWeight: 600,
                    letterSpacing: '0.05em',
                    cursor: 'pointer',
                    textTransform: 'uppercase',
                  }}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleUpdateStatus(nextAction.status)}
                >
                  {nextAction.label}
                </motion.button>
              )}

              {/* Current ride status indicator */}
              {activeRide && (
                <div style={{
                  marginTop: '10px',
                  padding: '10px 14px',
                  background: 'rgba(200, 191, 176, 0.06)',
                  border: '1px solid rgba(200, 191, 176, 0.12)',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontFamily: "'JetBrains Mono', monospace",
                  color: 'rgba(200,191,176,0.5)',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}>
                  Current status: <span style={{ color: 'rgba(200,191,176,0.85)' }}>{activeRide.status || 'UNKNOWN'}</span>
                </div>
              )}
            </motion.div>
          )}
          {activeTab === 'earnings' && (
            <motion.div
              key="earnings"
              className="dd__section"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ type: 'spring', ...HEAVY_SPRING }}
            >
              <DriverEarnings />
            </motion.div>
          )}
          {activeTab === 'rides' && (
            <motion.div
              key="rides"
              className="dd__section"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ type: 'spring', ...HEAVY_SPRING }}
            >
              <RideHistory />
            </motion.div>
          )}
          {activeTab === 'profile' && (
            <motion.div
              key="profile"
              className="dd__section"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ type: 'spring', ...HEAVY_SPRING }}
            >
              <DriverProfile />
            </motion.div>
          )}
          {activeTab === 'support' && (
            <motion.div
              key="support"
              className="dd__section"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ type: 'spring', ...HEAVY_SPRING }}
            >
              <div style={{ padding: '8px 0' }}>
                <span style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '0.68rem',
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: 'rgba(200,191,176,0.4)',
                }}>SUPPORT · COMPLAINTS</span>
                <h2 style={{
                  fontFamily: "'Geometric', 'DM Sans', sans-serif",
                  fontSize: '1.2rem',
                  fontWeight: 700,
                  color: 'rgba(200,191,176,0.95)',
                  margin: '6px 0 16px',
                }}>Driver Support</h2>
                <motion.button
                  style={{
                    width: '100%',
                    padding: '14px 20px',
                    borderRadius: '12px',
                    border: '1px solid rgba(200,191,176,0.15)',
                    background: 'rgba(200,191,176,0.06)',
                    color: 'rgba(200,191,176,0.85)',
                    fontFamily: "'Geometric', 'DM Sans', sans-serif",
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                  whileHover={{ scale: 1.01, background: 'rgba(200,191,176,0.1)' }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setComplaintOpen(true)}
                >
                  <span style={{ fontSize: '1rem' }}>⚑</span>
                  File a Complaint
                </motion.button>
              </div>

              <DriverComplaintPanel
                open={complaintOpen}
                onClose={() => setComplaintOpen(false)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Pane 3: Map (fills remaining space) ── */}
      <div className="dd__map-pane">
        <DriverMap driverLocation={driverLocation} />

        {/* Floating overlays inside the map pane */}

        {/* Incoming ride request sheet — driven by Zustand store */}
        <RideRequestSheet
          request={incomingRequest}
          onAccept={handleAcceptRide}
          onReject={dismissRequest}
        />

        {/* Active navigation HUD when on a ride */}
        <ActiveNavigationUI
          visible={isNavigating}
          eta={`${activeRide?.estimated_duration_mins ?? '--'} min`}
          distance={`${((activeRide?.distance_meters || 0) / 1000).toFixed(1)} km`}
          instruction={
            activeRide?.status === 'en_route_to_pickup' || activeRide?.status === 'accepted'
              ? 'Navigating to pickup…'
              : activeRide?.status === 'arrived'
                ? 'Waiting for passenger…'
                : 'En route to destination…'
          }
          passengerName={activeRide?.passenger?.name || 'Passenger'}
          dropoff={activeRide?.dropoff_address || '—'}
        />

        {/* Ride completion sheet */}
        <RideCompletionSheet
          visible={!!completedTrip}
          trip={completedTrip}
          onSubmit={handleCompletionSubmit}
        />
      </div>

      {/* Grain texture overlay */}
      <div className="dd__grain" />
    </div>
  );
}