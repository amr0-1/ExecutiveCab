// ═══════════════════════════════════════════════════════════════════════════
//  ActiveTripsPanel.jsx — Admin · Collapsible Active-Trip Drawer
//
//  Live data is now fetched from GET /api/admin/rides/active via adminApi.
//  Mock ACTIVE_TRIPS / FLEET_ROSTER imports have been eradicated.
//
//  Renders a smoked-glass panel with:
//    • Monospace trip IDs, blinking ETA, and live fare ticker
//    • Per-row action buttons: Message Driver · View Route
//    • RBAC: Cancel button is DISABLED for admin/super_admin role
//    • Loading skeleton, error card, and empty state (Smoked Glass)
//
//  Props:
//    selectedTripIds  {Set<string>}        trip IDs currently highlighted on map
//    onTripSelect     {(tripId)=>void}      toggle route thread for a trip
//    onForceCancel    {(tripId)=>void}      admin force-cancel action
//    onMessageDriver  {(driverId)=>void}    open driver message channel
//    onViewRoute      {(tripId)=>void}      ensure route is visible + fly-to
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import './ActiveTripsPanel.css';
import { getActiveRides } from '../../api/adminApi';
import { getUser } from '../../utils/devAuth';

// ─── Format trip ID into compact display form ─────────────────────────────
//   ObjectId '6610abc...'  →  '#TRP-ABC'
function formatTripId(id) {
  if (!id) return '#TRP-???';
  const short = String(id).slice(-6).toUpperCase();
  return `#TRP-${short}`;
}

// ─── ETA badge with live blink ────────────────────────────────────────────
function EtaBadge({ minutes }) {
  return (
    <span className="atp__eta" aria-label={`ETA ${minutes} minutes`}>
      <span className="atp__eta-dot" aria-hidden="true" />
      {String(minutes).padStart(2, '0')} MIN
    </span>
  );
}

// ─── Smoked Glass skeleton row ────────────────────────────────────────────
function SkeletonRow() {
  return (
    <div className="atp__row atp__row--skeleton" role="listitem">
      <span className="atp__active-bar" aria-hidden="true" />
      <div className="atp__row-top">
        <span className="atp__skeleton-block" style={{ width: 80 }} />
        <span className="atp__skeleton-block" style={{ width: 48 }} />
        <span className="atp__skeleton-block" style={{ width: 56 }} />
      </div>
      <div className="atp__row-mid">
        <span className="atp__skeleton-block" style={{ width: 100 }} />
        <span className="atp__skeleton-block" style={{ width: 90 }} />
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────
export default function ActiveTripsPanel({
  selectedTripIds,
  onTripSelect,
  onForceCancel,
  onMessageDriver,
  onViewRoute,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [trips, setTrips] = useState([]);

  // ── Get current user role for RBAC ─────────────────────────────────
  const currentUser = getUser();
  const isAdminRole = currentUser?.role === 'admin' || currentUser?.role === 'super_admin';
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ── Fetch active rides from API ──────────────────────────────────────
  const fetchTrips = useCallback(async () => {
    try {
      setError(null);
      const data = await getActiveRides();
      setTrips(data.rides ?? []);
    } catch (err) {
      setError(err.message || 'Failed to load active trips');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTrips();
    // Poll every 15 seconds for live updates
    const interval = setInterval(fetchTrips, 15000);
    return () => clearInterval(interval);
  }, [fetchTrips]);

  // ── Live fare ticker & ETA countdown (simulated overlay) ─────────────
  const [liveData, setLiveData] = useState({});

  // Seed liveData when trips change
  useEffect(() => {
    const seeded = {};
    trips.forEach((trip) => {
      seeded[trip._id] = {
        eta: trip.estimated_duration_mins ?? 10,
        fare: trip.estimated_fare ?? 0,
      };
    });
    setLiveData(seeded);
  }, [trips]);

  // Fare increments every 6s — small random ticks simulate meter running
  useEffect(() => {
    if (trips.length === 0) return;
    const id = setInterval(() => {
      setLiveData((prev) => {
        const next = {};
        trips.forEach((trip) => {
          const cur = prev[trip._id];
          if (!cur) return;
          next[trip._id] = {
            eta: cur.eta,
            fare: cur.fare + Math.floor(Math.random() * 3 + 1),
          };
        });
        return next;
      });
    }, 6000);
    return () => clearInterval(id);
  }, [trips]);

  // ETA counts down once per minute
  useEffect(() => {
    if (trips.length === 0) return;
    const id = setInterval(() => {
      setLiveData((prev) => {
        const next = {};
        trips.forEach((trip) => {
          const cur = prev[trip._id];
          if (!cur) return;
          next[trip._id] = { ...cur, eta: Math.max(0, cur.eta - 1) };
        });
        return next;
      });
    }, 60000);
    return () => clearInterval(id);
  }, [trips]);

  return (
    <aside
      className={`atp${collapsed ? ' atp--collapsed' : ''}`}
      aria-label="Active trips panel"
    >
      {/* ── Panel header ─────────────────────────────────────────────── */}
      <header className="atp__header">
        <motion.button
          className="atp__collapse-btn"
          onClick={() => setCollapsed((c) => !c)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand active trips panel' : 'Collapse active trips panel'}
          title={collapsed ? 'Expand' : 'Collapse'}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 420, damping: 26 }}
        >
          {collapsed ? '◀' : '▶'}
        </motion.button>

        {!collapsed && (
          <>
            <span className="atp__title">ACTIVE TRIPS</span>
            <span className="atp__count" aria-label={`${trips.length} active trips`}>
              {loading ? '…' : trips.length}
            </span>
          </>
        )}
      </header>

      {/* ── Trip data-grid ────────────────────────────────────────────── */}
      {!collapsed && (
        <div className="atp__grid" role="list" aria-label="Active trip list">

          {/* Loading skeleton */}
          {loading && (
            <>
              <SkeletonRow />
              <SkeletonRow />
              <SkeletonRow />
            </>
          )}

          {/* Error state */}
          {!loading && error && (
            <div className="atp__error-card" role="alert">
              <span className="atp__error-icon">⚠</span>
              <span className="atp__error-msg">{error}</span>
              <motion.button
                className="atp__btn atp__btn--route"
                onClick={fetchTrips}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                ↻ RETRY
              </motion.button>
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && trips.length === 0 && (
            <div className="atp__empty-state">
              <span className="atp__empty-icon" aria-hidden="true">◎</span>
              <span className="atp__empty-text">No active trips</span>
            </div>
          )}

          {/* Trip rows */}
          {!loading && !error && trips.map((trip) => {
            const isActive = selectedTripIds.has(trip._id);
            const live = liveData[trip._id] ?? { eta: trip.estimated_duration_mins ?? 0, fare: trip.estimated_fare ?? 0 };
            const driverName = trip.driver?.name ?? '—';
            const passengerName = trip.passenger?.name ?? '—';
            const vehicleModel = trip.driver?.driver_profile?.vehicle?.model ?? trip.tier ?? '—';
            const licensePlate = trip.driver?.driver_profile?.vehicle?.license_plate ?? '';

            return (
              <div
                key={trip._id}
                className={`atp__row${isActive ? ' atp__row--active' : ''}`}
                role="listitem"
                onClick={() => onTripSelect(trip._id)}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onTripSelect(trip._id);
                  }
                }}
                aria-label={`${formatTripId(trip._id)} · ${driverName} · ${passengerName}`}
                aria-pressed={isActive}
              >
                {/* Route-active indicator bar */}
                <span className="atp__active-bar" aria-hidden="true" />

                {/* ── Top line: ID · ETA · Fare ─────────────────────── */}
                <div className="atp__row-top">
                  <span className="atp__trip-id">{formatTripId(trip._id)}</span>
                  <EtaBadge minutes={live.eta} />
                  <span className="atp__fare">
                    ₹{live.fare.toLocaleString('en-IN')}
                  </span>
                </div>

                {/* ── Mid line: Driver → Passenger ──────────────────── */}
                <div className="atp__row-mid">
                  <span className="atp__driver">{driverName}</span>
                  <span className="atp__arrow" aria-hidden="true">→</span>
                  <span className="atp__passenger">{passengerName}</span>
                </div>

                {/* ── Sub line: Vehicle model ────────────────────────── */}
                <div className="atp__row-vehicle">
                  {vehicleModel}
                  {licensePlate && <span className="atp__plate">{licensePlate}</span>}
                </div>

                {/* ── Action button row ──────────────────────────────── */}
                <div className="atp__actions" role="group" aria-label="Trip actions">
                  <motion.button
                    className={`atp__btn atp__btn--cancel${isAdminRole ? ' atp__btn--disabled' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isAdminRole) onForceCancel(trip._id);
                    }}
                    title={isAdminRole ? 'Ride cancellation is restricted for administrators' : `Force cancel trip ${formatTripId(trip._id)}`}
                    aria-label={isAdminRole ? 'Cancel disabled for admin role' : `Force cancel ${formatTripId(trip._id)}`}
                    aria-disabled={isAdminRole}
                    whileHover={isAdminRole ? {} : { scale: 1.02 }}
                    whileTap={isAdminRole ? {} : { scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                    style={isAdminRole ? { opacity: 0.4, cursor: 'not-allowed' } : {}}
                  >
                    ✕ CANCEL
                  </motion.button>
                  <motion.button
                    className="atp__btn atp__btn--message"
                    onClick={(e) => { e.stopPropagation(); onMessageDriver(trip.driver?._id); }}
                    title={`Message ${driverName}`}
                    aria-label={`Message driver ${driverName}`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                  >
                    ✉ MSG
                  </motion.button>
                  <motion.button
                    className="atp__btn atp__btn--route"
                    onClick={(e) => { e.stopPropagation(); onViewRoute(trip._id); }}
                    title="View route on map"
                    aria-label={`View route for ${formatTripId(trip._id)}`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                  >
                    ⌖ ROUTE
                  </motion.button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
