// ═══════════════════════════════════════════════════════════════════════════
//  DriverDossier.jsx — Slide-out profile sheet (max-w-[600px])
//
//  Sections:
//    1. Personal Info      — avatar, name, email, phone, joined date
//    2. Vehicle Details    — model, plate, year, color, insurance
//    3. Trip Stats         — monospace stat grid (trips, revenue, rating, etc.)
//    4. Suspend Toggle     — heavy physical toggle switch
//
//  Props:
//    driver   {object|null}  selected driver from FLEET_ASSETS
//    onClose  {()=>void}     callback to close the panel
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './DriverDossier.css';

// ─── Pure SVG Sparkline ──────────────────────────────────────────────────
function RatingSparkline({ data, width = 520, height = 48 }) {
  const path = useMemo(() => {
    if (!data || data.length < 2) return { line: '', area: '' };

    const minY = 3.0;
    const maxY = 5.0;
    const padX = 4;
    const padY = 4;
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;

    const points = data.map((val, i) => {
      const x = padX + (i / (data.length - 1)) * usableW;
      const normalized = (val - minY) / (maxY - minY);
      const y = padY + usableH - normalized * usableH;
      return { x, y };
    });

    const lineD = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(' ');

    const areaD =
      lineD +
      ` L${points[points.length - 1].x.toFixed(1)},${height} ` +
      `L${points[0].x.toFixed(1)},${height} Z`;

    return { line: lineD, area: areaD };
  }, [data, width, height]);

  const thresholdY = useMemo(() => {
    const padY = 4;
    const usableH = height - padY * 2;
    return padY + usableH - ((4.0 - 3.0) / (5.0 - 3.0)) * usableH;
  }, [height]);

  const currentRating = data?.[data.length - 1]?.toFixed(1) ?? '—';

  return (
    <div className="dossier__sparkline-wrap">
      <div className="dossier__sparkline-header">
        <span className="dossier__sparkline-title">30-Day Rating Trend</span>
        <span className="dossier__sparkline-current">{currentRating} ★</span>
      </div>

      <svg
        className="dossier__sparkline-svg"
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Rating trend sparkline, current rating ${currentRating}`}
      >
        <defs>
          <linearGradient id="dossierSparkGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="rgba(200,191,176,0.12)" />
            <stop offset="100%" stopColor="rgba(200,191,176,0.01)" />
          </linearGradient>
        </defs>

        <line
          className="dossier__sparkline-threshold"
          x1="0" y1={thresholdY}
          x2={width} y2={thresholdY}
        />
        <text className="dossier__sparkline-ylabel" x="2" y={thresholdY - 2}>4.0</text>
        <text className="dossier__sparkline-ylabel" x="2" y={height - 2}>3.0</text>

        {path.area && <path className="dossier__sparkline-area" d={path.area} />}
        {path.line && <path className="dossier__sparkline-line" d={path.line} />}
      </svg>
    </div>
  );
}

// ─── Heavy physical toggle switch ────────────────────────────────────────
function SuspendToggle({ suspended, onToggle }) {
  return (
    <div className="dossier__suspend-row">
      <div className="dossier__suspend-label-group">
        <span className="dossier__suspend-label">Suspend Driver</span>
        <span className="dossier__suspend-hint">
          {suspended ? 'Driver is currently suspended' : 'Driver is active on the platform'}
        </span>
      </div>

      <motion.button
        type="button"
        className={`dossier__toggle${suspended ? ' dossier__toggle--on' : ''}`}
        onClick={onToggle}
        role="switch"
        aria-checked={suspended}
        aria-label="Suspend driver toggle"
        whileTap={{ scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 500, damping: 28 }}
      >
        <motion.span
          className="dossier__toggle-knob"
          layout
          transition={{ type: 'spring', stiffness: 700, damping: 30, mass: 0.8 }}
        />
      </motion.button>
    </div>
  );
}

// ─── Info row helper ─────────────────────────────────────────────────────
function InfoRow({ label, value }) {
  return (
    <div className="dossier__info-row">
      <span className="dossier__info-label">{label}</span>
      <span className="dossier__info-value">{value ?? '—'}</span>
    </div>
  );
}

// ─── Panel animation ─────────────────────────────────────────────────────
const PANEL_SPRING = {
  type: 'spring',
  stiffness: 340,
  damping: 32,
  mass: 0.9,
};

// ─── Main component ───────────────────────────────────────────────────────
export default function DriverDossier({ driver, onClose }) {
  const [suspended, setSuspended] = useState(false);

  // Empty state
  if (!driver) {
    return (
      <motion.aside
        className="dossier dossier--empty"
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={PANEL_SPRING}
        aria-label="Driver dossier — no selection"
      >
        <span className="dossier__empty-msg">
          Select a row from the Asset Ledger to view driver details
        </span>
      </motion.aside>
    );
  }

  const initials = driver.driverName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('');

  const handleSuspendToggle = () => {
    setSuspended((prev) => !prev);
    // eslint-disable-next-line no-console
    console.warn('[DOSSIER] Toggle suspend for:', driver.id, '→', !suspended);
  };

  return (
    <AnimatePresence mode="wait">
      <motion.aside
        className="dossier"
        key={driver.id}
        initial={{ opacity: 0, x: 600 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 600 }}
        transition={PANEL_SPRING}
        aria-label={`Driver dossier for ${driver.driverName}`}
      >
        {/* ── Header bar ──────────────────────────────────────────────── */}
        <div className="dossier__header-bar">
          <span className="dossier__header-tag">Driver Dossier</span>
          <button
            type="button"
            className="dossier__close-btn"
            onClick={onClose}
            aria-label="Close dossier"
          >
            ✕
          </button>
        </div>

        {/* Scrollable content */}
        <div className="dossier__scroll">

          {/* ── Identity strip ─────────────────────────────────────────── */}
          <div className="dossier__identity">
            <div className="dossier__avatar">{initials}</div>
            <div className="dossier__identity-text">
              <h3 className="dossier__name">{driver.driverName}</h3>
              <span className="dossier__subtitle">{driver.vehicleModel}</span>
              <span className="dossier__plate-tag">{driver.licensePlate}</span>
            </div>
          </div>

          <div className="dossier__rule" />

          {/* ── Section 1: Personal Info ────────────────────────────────── */}
          <span className="dossier__section-label">Personal Info</span>
          <div className="dossier__info-block">
            <InfoRow label="Full Name" value={driver.driverName} />
            <InfoRow label="Email" value={driver.email ?? `${driver.driverName.split(' ')[0].toLowerCase()}@executive.ride`} />
            <InfoRow label="Phone" value={driver.phone ?? '+91 9XXXXXXX00'} />
            <InfoRow label="City" value={driver.city ?? 'Rajkot, GJ'} />
            <InfoRow label="Joined" value={driver.joinedDate ?? 'Jan 2025'} />
          </div>

          <div className="dossier__rule" />

          {/* ── Section 2: Vehicle Details ──────────────────────────────── */}
          <span className="dossier__section-label">Vehicle Details</span>
          <div className="dossier__info-block">
            <InfoRow label="Model" value={driver.vehicleModel} />
            <InfoRow label="License Plate" value={driver.licensePlate} />
            <InfoRow label="Year" value={driver.vehicleYear ?? '2023'} />
            <InfoRow label="Color" value={driver.vehicleColor ?? 'Pearl White'} />
            <InfoRow label="Insurance" value={driver.insuranceExpiry ?? 'Valid till Dec 2026'} />
          </div>

          <div className="dossier__rule" />

          {/* ── Section 3: Trip Stats (Monospace) ──────────────────────── */}
          <span className="dossier__section-label">Trip Stats</span>

          <div className="dossier__stats-grid">
            <div className="dossier__stat">
              <span className="dossier__stat-label">Total Trips</span>
              <span className="dossier__stat-value">{driver.totalTrips ?? 0}</span>
            </div>
            <div className="dossier__stat">
              <span className="dossier__stat-label">Revenue</span>
              <span className="dossier__stat-value">
                ₹{driver.revenue?.toLocaleString('en-IN') ?? '0'}
              </span>
            </div>
            <div className="dossier__stat">
              <span className="dossier__stat-label">Acceptance</span>
              <span className={`dossier__stat-value${driver.acceptanceRate >= 85 ? ' dossier__stat-value--accent' : ' dossier__stat-value--warn'}`}>
                {driver.acceptanceRate ?? 0}%
              </span>
            </div>
            <div className="dossier__stat">
              <span className="dossier__stat-label">Avg Rating</span>
              <span className="dossier__stat-value">
                {driver.ratingTrend?.[driver.ratingTrend.length - 1]?.toFixed(1) ?? '—'} ★
              </span>
            </div>
            <div className="dossier__stat">
              <span className="dossier__stat-label">Distance</span>
              <span className="dossier__stat-value">
                {driver.totalKm?.toLocaleString('en-IN') ?? '12,480'} km
              </span>
            </div>
            <div className="dossier__stat">
              <span className="dossier__stat-label">Cancellations</span>
              <span className="dossier__stat-value">
                {driver.cancellations ?? 3}
              </span>
            </div>
          </div>

          {/* ── Rating Sparkline ──────────────────────────────────────── */}
          {driver.ratingTrend && driver.ratingTrend.length > 1 && (
            <RatingSparkline data={driver.ratingTrend} />
          )}

          <div className="dossier__rule" />

          {/* ── Suspend Toggle ────────────────────────────────────────── */}
          <span className="dossier__section-label">Account Control</span>
          <SuspendToggle
            suspended={suspended}
            onToggle={handleSuspendToggle}
          />

          <div className="dossier__rule" />

          {/* ── Quick actions ─────────────────────────────────────────── */}
          <span className="dossier__section-label">Actions</span>
          <div className="dossier__actions">
            <motion.button
              type="button"
              className="dossier__action-btn"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                // eslint-disable-next-line no-console
                console.info('[DOSSIER] Message driver:', driver.id);
              }}
            >
              Message
            </motion.button>
            <motion.button
              type="button"
              className="dossier__action-btn"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                // eslint-disable-next-line no-console
                console.info('[DOSSIER] Edit profile:', driver.id);
              }}
            >
              Edit Profile
            </motion.button>
          </div>

        </div>
      </motion.aside>
    </AnimatePresence>
  );
}
