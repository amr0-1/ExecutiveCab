// ═══════════════════════════════════════════════════════════════════════════
//  LiveStatusMonitor.jsx — Side-panel widget: Last Active + Current Ride Status
//
//  Displays a selected driver's live telemetry:
//    · Last Active Time   — JetBrains Mono, e.g. 14:32:01 IST
//    · Current Ride Status — LiveStatusPill badge
//    · Ride ID / ETA       — monospace data row if on-trip
//
//  Design: Smoked Glass panel (bg-black/65 backdrop-blur-md)
//          Vantablack · Machined Metal · Champagne accents
// ═══════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import LiveStatusPill from './LiveStatusPills';
import './LiveStatusMonitor.css';

// ─── Helpers ─────────────────────────────────────────────────────────────

/** Return a deterministic "last active" time string seeded from driver id */
function seedLastActive(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  const hours = Math.abs(h % 24);
  const mins  = Math.abs((h >> 5) % 60);
  const secs  = Math.abs((h >> 10) % 60);
  return [hours, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

/** Deterministic ETA minutes from driver id */
function seedETA(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 37 + id.charCodeAt(i)) | 0;
  return 3 + Math.abs(h % 22);
}

/** Deterministic fake ride-id */
function seedRideId(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 41 + id.charCodeAt(i)) | 0;
  return `RD-${String(Math.abs(h % 99999)).padStart(5, '0')}`;
}

// ─── Framer Motion presets ───────────────────────────────────────────────
const PANEL_VARIANTS = {
  hidden:  { opacity: 0, x: 12 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { type: 'spring', stiffness: 380, damping: 28, mass: 0.7 },
  },
  exit:    { opacity: 0, x: 12, transition: { duration: 0.14 } },
};

const ROW_VARIANTS = {
  hidden:  { opacity: 0, y: 6 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.04 * i, duration: 0.22, ease: [0.22, 1, 0.36, 1] },
  }),
};

// ─── Main component ──────────────────────────────────────────────────────

/**
 * LiveStatusMonitor — side-panel widget for a single selected driver.
 *
 * @param {{ driver?: object }} props
 *   driver shape: { id, name, status, vehicleModel, licensePlate, location }
 */
export default function LiveStatusMonitor({ driver }) {
  const lastActive = useMemo(
    () => (driver ? seedLastActive(driver.id) : null),
    [driver],
  );

  const rideId = useMemo(
    () => (driver ? seedRideId(driver.id) : null),
    [driver],
  );

  const eta = useMemo(
    () => (driver ? seedETA(driver.id) : null),
    [driver],
  );

  const isOnTrip = driver?.status === 'on-trip';

  // Driver initials for avatar
  const initials = driver
    ? driver.name.split(' ').slice(0, 2).map((w) => w[0]).join('')
    : '';

  return (
    <AnimatePresence mode="wait">
      {!driver ? (
        /* ── Empty state ─────────────────────────────────────────────── */
        <motion.div
          key="empty"
          className="lsm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="lsm__header">
            <span className="lsm__eyebrow">LIVE · MONITOR</span>
            <h3 className="lsm__title">Status Monitor</h3>
          </div>
          <div className="lsm__empty">
            Select a driver from the Fleet Ledger to view live status
          </div>
        </motion.div>
      ) : (
        /* ── Populated state ─────────────────────────────────────────── */
        <motion.div
          key={driver.id}
          className="lsm"
          variants={PANEL_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
        >
          {/* Header */}
          <div className="lsm__header">
            <span className="lsm__eyebrow">LIVE · MONITOR</span>
            <h3 className="lsm__title">Status Monitor</h3>
          </div>

          {/* Driver info strip */}
          <div className="lsm__driver-info">
            <span className="lsm__driver-avatar" aria-hidden="true">
              {initials}
            </span>
            <div className="lsm__driver-meta">
              <span className="lsm__driver-name">{driver.name}</span>
              <span className="lsm__driver-id">{driver.id}</span>
            </div>
          </div>

          {/* Data rows */}
          <div className="lsm__body">
            {/* Row 1 — Current Status */}
            <motion.div
              className="lsm__row"
              custom={0}
              variants={ROW_VARIANTS}
              initial="hidden"
              animate="visible"
            >
              <span className="lsm__label">Status</span>
              <div className="lsm__ride-status">
                <LiveStatusPill status={driver.status} />
              </div>
            </motion.div>

            {/* Row 2 — Last Active Time */}
            <motion.div
              className="lsm__row"
              custom={1}
              variants={ROW_VARIANTS}
              initial="hidden"
              animate="visible"
            >
              <span className="lsm__label">Last Active</span>
              <span className="lsm__value">
                <span className="lsm__timestamp">{lastActive}</span>
                <span className="lsm__tz">IST</span>
              </span>
            </motion.div>

            {/* Row 3 — Vehicle */}
            <motion.div
              className="lsm__row"
              custom={2}
              variants={ROW_VARIANTS}
              initial="hidden"
              animate="visible"
            >
              <span className="lsm__label">Vehicle</span>
              <span className="lsm__value">{driver.vehicleModel}</span>
            </motion.div>

            {/* Row 4 — License Plate */}
            <motion.div
              className="lsm__row"
              custom={3}
              variants={ROW_VARIANTS}
              initial="hidden"
              animate="visible"
            >
              <span className="lsm__label">Plate</span>
              <span className="lsm__value lsm__timestamp">{driver.licensePlate}</span>
            </motion.div>

            {/* Row 5 — Ride ID (only when on-trip) */}
            {isOnTrip && (
              <motion.div
                className="lsm__row"
                custom={4}
                variants={ROW_VARIANTS}
                initial="hidden"
                animate="visible"
              >
                <span className="lsm__label">Ride ID</span>
                <span className="lsm__value lsm__timestamp">{rideId}</span>
              </motion.div>
            )}

            {/* Row 6 — ETA (only when on-trip) */}
            {isOnTrip && (
              <motion.div
                className="lsm__row"
                custom={5}
                variants={ROW_VARIANTS}
                initial="hidden"
                animate="visible"
              >
                <span className="lsm__label">ETA</span>
                <span className="lsm__value">
                  <span className="lsm__timestamp">{eta}</span>
                  <span className="lsm__tz">min</span>
                </span>
              </motion.div>
            )}

            {/* Pulsing live indicator at bottom */}
            <div className="lsm__row" style={{ justifyContent: 'center' }}>
              <span className="lsm__live-dot" aria-label="Live connection active" />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
