import { useState } from 'react';
import { motion, useMotionValue, useTransform, useDragControls } from 'framer-motion';
import './DriverInfoSheet.css';

// ─── Framer presets — heavy spring for weighted, metallic bottom-sheet snap ──
const SPRING_HEAVY = { type: 'spring', damping: 25, stiffness: 120, mass: 1.2 };

// ─── Snap thresholds in pixels ─────────────────────────────────────────────
const SNAP_OPEN    = 0;       // fully expanded
const SNAP_PEEK    = 280;     // collapsed peek strip
const DRAG_DISMISS = 400;     // drag past this → collapse

// ─── Champagne star badge ──────────────────────────────────────────────────
function ChampagneStar({ rating }) {
  return (
    <span className="dis-star" aria-label={`Rated ${rating} out of 5`}>
      <svg
        className="dis-star__icon"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 2l2.9 6.26L22 9.27l-5 4.87L18.18 22 12 18.27 5.82 22 7 14.14 2 9.27l7.1-1.01L12 2z" />
      </svg>
      <span className="dis-star__value">{rating.toFixed(1)}</span>
    </span>
  );
}

// ─── Stamped metal license plate ───────────────────────────────────────────
function LicensePlate({ plate }) {
  return (
    <div className="dis-plate" aria-label={`License plate ${plate}`}>
      <span className="dis-plate__text">{plate}</span>
    </div>
  );
}

// ─── Main Driver Info Sheet ────────────────────────────────────────────────
export default function DriverInfoSheet({ driver, onClose }) {
  const [expanded, setExpanded] = useState(true);

  const dragY       = useMotionValue(0);
  const dragControls = useDragControls();

  // Backdrop fades as sheet is dragged down
  const backdropOpacity = useTransform(dragY, [0, SNAP_PEEK], [1, 0]);

  function handleDragEnd(_, info) {
    if (info.offset.y > DRAG_DISMISS || info.velocity.y > 600) {
      setExpanded(false);
      onClose?.();
    } else if (info.offset.y > SNAP_PEEK / 2) {
      setExpanded(false);
    } else {
      setExpanded(true);
    }
  }

  if (!driver) return null;

  return (
    <div className="dis-wrapper" role="dialog" aria-modal="true" aria-label="Driver information">

      {/* Scrim / backdrop */}
      <motion.div
        className="dis-scrim"
        style={{ opacity: backdropOpacity }}
        onClick={() => { setExpanded(false); onClose?.(); }}
        aria-hidden="true"
      />

      {/* ── Bottom sheet ────────────────────────────────────────────────── */}
      <motion.div
        className="dis-sheet"
        drag="y"
        dragControls={dragControls}
        dragConstraints={{ top: 0, bottom: SNAP_PEEK }}
        dragElastic={0.15}
        onDragEnd={handleDragEnd}
        initial={{ y: '100%' }}
        animate={{ y: expanded ? SNAP_OPEN : SNAP_PEEK }}
        exit={{ y: '100%' }}
        transition={SPRING_HEAVY}
        style={{ y: dragY }}
      >

        {/* Drag handle */}
        <div
          className="dis-handle"
          onPointerDown={(e) => dragControls.start(e)}
          aria-hidden="true"
        >
          <span className="dis-handle__bar" />
        </div>

        {/* ── Driver header ─────────────────────────────────────────────── */}
        <div className="dis-header">

          {/* Avatar — desaturated to match dark aesthetic */}
          <div className="dis-avatar">
            {driver.avatarUrl ? (
              <img
                className="dis-avatar__img"
                src={driver.avatarUrl}
                alt={`${driver.name} ${driver.surname}`}
                loading="eager"
              />
            ) : (
              <span className="dis-avatar__initials">{driver.avatarInitials}</span>
            )}
          </div>

          {/* Name + rating */}
          <div className="dis-identity">
            <h2 className="dis-identity__name">
              {driver.name} {driver.surname}
            </h2>
            <div className="dis-identity__meta">
              <ChampagneStar rating={driver.rating} />
              <span className="dis-identity__trips">{driver.trips.toLocaleString()} trips</span>
            </div>
          </div>
        </div>

        {/* ── Divider ───────────────────────────────────────────────────── */}
        <div className="dis-divider" aria-hidden="true" />

        {/* ── Vehicle section ───────────────────────────────────────────── */}
        <div className="dis-vehicle">
          <span className="dis-vehicle__label">VEHICLE</span>
          <p className="dis-vehicle__model">{driver.vehicleModel || driver.vehicle}</p>
          <LicensePlate plate={driver.licensePlate || driver.plate} />
        </div>

        {/* ── ETA badge ─────────────────────────────────────────────────── */}
        <div className="dis-eta">
          <span className="dis-eta__label">ARRIVING IN</span>
          <span className="dis-eta__value">{driver.eta} min</span>
        </div>

      </motion.div>
    </div>
  );
}
