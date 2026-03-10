// ═══════════════════════════════════════════════════════════════════════════
//  DriverDossier.jsx — Side-panel driver profile with performance metrics
//
//  Shows:
//    • Driver identity (avatar, name, vehicle, plate)
//    • Performance metrics grid (Acceptance Rate, Revenue, Trips, Rating)
//    • Pure CSS/SVG sparkline — 30-day rating trend
//    • Action bar: Message · Suspend
//
//  Props:
//    driver   {object|null}  selected driver from FLEET_ASSETS
//    onClose  {()=>void}     callback to close the panel
// ═══════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import './DriverDossier.css';

// ─── Pure SVG Sparkline ──────────────────────────────────────────────────
//  Renders a 30-point rating trend line with a filled area gradient
//  against the vantablack background. Entirely CSS/SVG — no charting lib.

function RatingSparkline({ data, width = 280, height = 48 }) {
  const path = useMemo(() => {
    if (!data || data.length < 2) return { line: '', area: '' };

    const minY = 3.0;   // rating floor
    const maxY = 5.0;   // rating ceiling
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

    // Closed area path (line + bottom edge)
    const areaD =
      lineD +
      ` L${points[points.length - 1].x.toFixed(1)},${height} ` +
      `L${points[0].x.toFixed(1)},${height} Z`;

    return { line: lineD, area: areaD };
  }, [data, width, height]);

  // Threshold line at 4.0 rating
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
          <linearGradient id="sparkGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="rgba(200,191,176,0.12)" />
            <stop offset="100%" stopColor="rgba(200,191,176,0.01)" />
          </linearGradient>
        </defs>

        {/* Threshold reference line at 4.0 */}
        <line
          className="dossier__sparkline-threshold"
          x1="0"
          y1={thresholdY}
          x2={width}
          y2={thresholdY}
        />

        {/* Y-axis labels */}
        <text className="dossier__sparkline-ylabel" x="2" y={thresholdY - 2}>4.0</text>
        <text className="dossier__sparkline-ylabel" x="2" y={height - 2}>3.0</text>

        {/* Filled area */}
        {path.area && <path className="dossier__sparkline-area" d={path.area} />}

        {/* Line */}
        {path.line && <path className="dossier__sparkline-line" d={path.line} />}
      </svg>
    </div>
  );
}

// ─── Panel animation ─────────────────────────────────────────────────────
const PANEL_SPRING = {
  type: 'spring',
  stiffness: 380,
  damping: 30,
  mass: 0.8,
};

// ─── Main component ───────────────────────────────────────────────────────
export default function DriverDossier({ driver, onClose }) {
  // Empty state
  if (!driver) {
    return (
      <motion.aside
        className="dossier dossier--empty"
        initial={{ opacity: 0, x: 20 }}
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

  return (
    <motion.aside
      className="dossier"
      key={driver.id}
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={PANEL_SPRING}
      aria-label={`Driver dossier for ${driver.driverName}`}
    >
      {/* Close */}
      <div className="dossier__close-bar">
        <button
          type="button"
          className="dossier__close-btn"
          onClick={onClose}
          aria-label="Close dossier"
        >
          ✕
        </button>
      </div>

      {/* ── Identity ─────────────────────────────────────────────────── */}
      <div className="dossier__identity">
        <div className="dossier__avatar">{initials}</div>
        <h3 className="dossier__name">{driver.driverName}</h3>
        <span className="dossier__subtitle">{driver.vehicleModel}</span>
        <span className="dossier__plate-tag">{driver.licensePlate}</span>
      </div>

      <div className="dossier__rule" />

      {/* ── Performance Metrics Grid ─────────────────────────────────── */}
      <span className="dossier__section-label">Performance Metrics</span>

      <div className="dossier__metrics-grid">
        {/* Acceptance Rate */}
        <div className="dossier__metric">
          <span className="dossier__metric-label">Acceptance Rate</span>
          <span className={`dossier__metric-value${driver.acceptanceRate >= 85 ? ' dossier__metric-value--accent' : ' dossier__metric-value--warn'}`}>
            {driver.acceptanceRate}%
          </span>
        </div>

        {/* Revenue */}
        <div className="dossier__metric">
          <span className="dossier__metric-label">Revenue</span>
          <span className="dossier__metric-value">
            ₹{driver.revenue?.toLocaleString('en-IN') ?? '0'}
          </span>
          <span className="dossier__metric-unit">this month</span>
        </div>

        {/* Total Trips */}
        <div className="dossier__metric">
          <span className="dossier__metric-label">Total Trips</span>
          <span className="dossier__metric-value">{driver.totalTrips}</span>
          <span className="dossier__metric-unit">lifetime</span>
        </div>

        {/* Current Rating */}
        <div className="dossier__metric">
          <span className="dossier__metric-label">Rating</span>
          <span className="dossier__metric-value">
            {driver.ratingTrend?.[driver.ratingTrend.length - 1]?.toFixed(1) ?? '—'}
          </span>
          <span className="dossier__metric-unit">★ avg</span>
        </div>
      </div>

      {/* ── 30-Day Rating Sparkline ──────────────────────────────────── */}
      {driver.ratingTrend && driver.ratingTrend.length > 1 && (
        <RatingSparkline data={driver.ratingTrend} />
      )}

      <div className="dossier__rule" />

      {/* ── Action buttons ───────────────────────────────────────────── */}
      <span className="dossier__section-label">Actions</span>
      <div className="dossier__actions">
        <motion.button
          type="button"
          className="dossier__action-btn"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            console.info('[DOSSIER] Message driver:', driver.id);
          }}
        >
          Message
        </motion.button>
        <motion.button
          type="button"
          className="dossier__action-btn dossier__action-btn--danger"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            console.warn('[DOSSIER] Suspend driver:', driver.id);
          }}
        >
          Suspend
        </motion.button>
      </div>
    </motion.aside>
  );
}
