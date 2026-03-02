// ═══════════════════════════════════════════════════════════════════════════
//  ActiveTripsPanel.jsx — Phase 2 Admin · Collapsible Active-Trip Drawer
//
//  A smoked-glass panel docked to the right edge of the map canvas.
//  Renders a live data-grid of all active rides with:
//    • Monospace trip IDs, blinking ETA, and live fare ticker
//    • Per-row action buttons: Force Cancel · Message Driver · View Route
//    • Click any row to toggle the glowing route thread on GlobalFleetMap
//
//  Props:
//    selectedTripIds  {Set<string>}        trip IDs currently highlighted on map
//    onTripSelect     {(tripId)=>void}      toggle route thread for a trip
//    onForceCancel    {(tripId)=>void}      admin force-cancel action
//    onMessageDriver  {(driverId)=>void}    open driver message channel
//    onViewRoute      {(tripId)=>void}      ensure route is visible + fly-to
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import './ActiveTripsPanel.css';
import { ACTIVE_TRIPS, FLEET_ROSTER } from '../../utils/mockAdminData';
import { formatINR } from '../../utils/currency';

// ─── Build a fast driver look-up from the roster ──────────────────────────
const DRIVER_BY_ID = Object.fromEntries(FLEET_ROSTER.map((d) => [d.id, d]));

// ─── Format trip ID into compact display form ─────────────────────────────
//   'trip-alpha-001'  →  'TRP-Α-001'
const GREEK = { alpha: 'Α', beta: 'Β', gamma: 'Γ', delta: 'Δ' };
function formatTripId(id) {
  const parts = id.split('-');
  const letter = GREEK[parts[1]] ?? parts[1].toUpperCase().slice(0, 1);
  return `TRP-${letter}-${parts[2]}`;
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

// ─── Main component ───────────────────────────────────────────────────────
export default function ActiveTripsPanel({
  selectedTripIds,
  onTripSelect,
  onForceCancel,
  onMessageDriver,
  onViewRoute,
}) {
  const [collapsed, setCollapsed] = useState(false);

  // ── Live fare ticker & ETA countdown ─────────────────────────────────
  const [liveData, setLiveData] = useState(() =>
    Object.fromEntries(
      ACTIVE_TRIPS.map((t) => [t.tripId, { eta: t.eta, fare: t.currentFare }])
    )
  );

  // Fare increments every 6 s — small random ticks simulate meter running
  useEffect(() => {
    const id = setInterval(() => {
      setLiveData((prev) => {
        const next = {};
        ACTIVE_TRIPS.forEach((trip) => {
          const cur = prev[trip.tripId];
          next[trip.tripId] = {
            eta:  cur.eta,
            fare: cur.fare + Math.floor(Math.random() * 3 + 1),
          };
        });
        return next;
      });
    }, 6000);
    return () => clearInterval(id);
  }, []);

  // ETA counts down once per minute
  useEffect(() => {
    const id = setInterval(() => {
      setLiveData((prev) => {
        const next = {};
        ACTIVE_TRIPS.forEach((trip) => {
          const cur = prev[trip.tripId];
          next[trip.tripId] = { ...cur, eta: Math.max(0, cur.eta - 1) };
        });
        return next;
      });
    }, 60000);
    return () => clearInterval(id);
  }, []);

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
            <span className="atp__count" aria-label={`${ACTIVE_TRIPS.length} active trips`}>
              {ACTIVE_TRIPS.length}
            </span>
          </>
        )}
      </header>

      {/* ── Trip data-grid ────────────────────────────────────────────── */}
      {!collapsed && (
        <div className="atp__grid" role="list" aria-label="Active trip list">
          {ACTIVE_TRIPS.map((trip) => {
            const driver    = DRIVER_BY_ID[trip.driverId];
            const isActive  = selectedTripIds.has(trip.tripId);
            const live      = liveData[trip.tripId] ?? { eta: trip.eta, fare: trip.currentFare };

            return (
              <div
                key={trip.tripId}
                className={`atp__row${isActive ? ' atp__row--active' : ''}`}
                role="listitem"
                onClick={() => onTripSelect(trip.tripId)}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onTripSelect(trip.tripId);
                  }
                }}
                aria-label={`${formatTripId(trip.tripId)} · ${driver?.name} · ${trip.passengerName}`}
                aria-pressed={isActive}
              >
                {/* Route-active indicator bar */}
                <span className="atp__active-bar" aria-hidden="true" />

                {/* ── Top line: ID · ETA · Fare ─────────────────────── */}
                <div className="atp__row-top">
                  <span className="atp__trip-id">{formatTripId(trip.tripId)}</span>
                  <EtaBadge minutes={live.eta} />
                  <span className="atp__fare">
                    ₹{live.fare.toLocaleString('en-IN')}
                  </span>
                </div>

                {/* ── Mid line: Driver → Passenger ──────────────────── */}
                <div className="atp__row-mid">
                  <span className="atp__driver">{driver?.name ?? '—'}</span>
                  <span className="atp__arrow" aria-hidden="true">→</span>
                  <span className="atp__passenger">{trip.passengerName}</span>
                </div>

                {/* ── Sub line: Vehicle model ────────────────────────── */}
                <div className="atp__row-vehicle">
                  {driver?.vehicleModel ?? '—'}
                  <span className="atp__plate">{driver?.licensePlate}</span>
                </div>

                {/* ── Action button row ──────────────────────────────── */}
                <div className="atp__actions" role="group" aria-label="Trip actions">
                  <motion.button
                    className="atp__btn atp__btn--cancel"
                    onClick={(e) => { e.stopPropagation(); onForceCancel(trip.tripId); }}
                    title={`Force cancel trip ${formatTripId(trip.tripId)}`}
                    aria-label={`Force cancel ${formatTripId(trip.tripId)}`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                  >
                    ✕ CANCEL
                  </motion.button>
                  <motion.button
                    className="atp__btn atp__btn--message"
                    onClick={(e) => { e.stopPropagation(); onMessageDriver(trip.driverId); }}
                    title={`Message ${driver?.name}`}
                    aria-label={`Message driver ${driver?.name}`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                  >
                    ✉ MSG
                  </motion.button>
                  <motion.button
                    className="atp__btn atp__btn--route"
                    onClick={(e) => { e.stopPropagation(); onViewRoute(trip.tripId); }}
                    title="View route on map"
                    aria-label={`View route for ${formatTripId(trip.tripId)}`}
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
