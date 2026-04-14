import { useState } from 'react';
import { motion, useMotionValue, useTransform, useDragControls } from 'framer-motion';
import useRideStore from '../store/useRideStore';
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
      <span className="dis-star__value font-mono">{Number(rating).toFixed(1)}</span>
    </span>
  );
}

// ─── Stamped metal license plate ───────────────────────────────────────────
function LicensePlate({ plate }) {
  return (
    <div className="dis-plate" aria-label={`License plate ${plate}`}>
      <span className="dis-plate__text font-mono">{plate}</span>
    </div>
  );
}

// ─── Loading Skeleton ──────────────────────────────────────────────────────
function DriverInfoSkeleton() {
  return (
    <div className="dis-wrapper" role="dialog" aria-modal="true" aria-label="Loading driver information">
      <motion.div
        className="dis-sheet"
        initial={{ y: '100%' }}
        animate={{ y: SNAP_OPEN }}
        transition={SPRING_HEAVY}
      >
        <div className="dis-handle"><span className="dis-handle__bar" /></div>
        <div className="dis-header" style={{ opacity: 0.5 }}>
          <div className="dis-avatar" style={{ backgroundColor: 'rgba(255,255,255,0.05)' }} />
          <div className="dis-identity">
            <div style={{ width: '120px', height: '24px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '4px', marginBottom: '8px' }} />
            <div style={{ width: '80px', height: '14px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '2px' }} />
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Main Driver Info Sheet ────────────────────────────────────────────────
export default function DriverInfoSheet({ onClose }) {
  const [expanded, setExpanded] = useState(true);

  const { activeRide } = useRideStore();
  const driver = activeRide?.driver;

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

  if (!driver) return <DriverInfoSkeleton />;

  // Normalize data structure for live DB record
  const dp = driver.driver_profile || {};
  const vehicle = dp.vehicle || {};
  
  const avatarInitials = driver.name ? `${driver.name[0]}${(driver.surname || '')[0] || ''}`.toUpperCase() : 'DR';
  const fullName = `${driver.name || 'Driver'} ${driver.surname || ''}`.trim();
  const rating = dp.rating?.average || 5.0;
  const trips = dp.totalTrips || 0;
  const vModel = vehicle.model && vehicle.make ? `${vehicle.make} ${vehicle.model}` : (vehicle.model || 'Executive Sedan');
  const licensePlate = vehicle.license_plate || '—';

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
            {driver.profilePhoto ? (
              <img
                className="dis-avatar__img"
                src={driver.profilePhoto}
                alt={fullName}
                loading="eager"
              />
            ) : (
              <span className="dis-avatar__initials">{avatarInitials}</span>
            )}
          </div>

          {/* Name + rating */}
          <div className="dis-identity">
            <h2 className="dis-identity__name">
              {fullName}
            </h2>
            <div className="dis-identity__meta">
              <ChampagneStar rating={rating} />
              <span className="dis-identity__trips font-mono">{trips.toLocaleString()}</span><span> trips</span>
            </div>
          </div>
        </div>

        {/* ── Divider ───────────────────────────────────────────────────── */}
        <div className="dis-divider" aria-hidden="true" />

        {/* ── Vehicle section ───────────────────────────────────────────── */}
        <div className="dis-vehicle">
          <span className="dis-vehicle__label">VEHICLE</span>
          <p className="dis-vehicle__model font-mono">{vModel}</p>
          <LicensePlate plate={licensePlate} />
        </div>

        {/* ── ETA badge ─────────────────────────────────────────────────── */}
        <div className="dis-eta">
          <span className="dis-eta__label">ARRIVING IN</span>
          <span className="dis-eta__value font-mono">{driver.eta || 5} min</span>
        </div>

      </motion.div>
    </div>
  );
}
