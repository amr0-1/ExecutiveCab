import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './MatchingOverlay.css';
import { MATCHED_DRIVER } from '../utils/mockData';

// ─── Framer presets — cinematic + heavy spring ────────────────────────────────
const CINEMATIC_FADE = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit:    { opacity: 0, y: -10 },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
};
const SPRING_HEAVY = { type: 'spring', damping: 25, stiffness: 120, mass: 1.2 };

// ─── Driver pool — the featured matched driver plus supplementary entries ──────
const MOCK_DRIVERS = [
  MATCHED_DRIVER,
  {
    id:             'drv-alt-01',
    name:           'Arjun',
    surname:        'Mehta',
    rating:         4.95,
    trips:          1632,
    vehicle:        'Toyota Camry',
    vehicleModel:   'Toyota Camry',
    plate:          'GJ-01-CX-5678',
    licensePlate:   'GJ-01-CX-5678',
    avatarInitials: 'AM',
    avatarUrl:      'https://i.pravatar.cc/150?u=arjun-mehta',
    eta:            6,
  },
  {
    id:             'drv-alt-02',
    name:           'Rohan',
    surname:        'Shah',
    rating:         4.88,
    trips:          874,
    vehicle:        'Honda City',
    vehicleModel:   'Honda City',
    plate:          'GJ-04-DZ-9012',
    licensePlate:   'GJ-04-DZ-9012',
    avatarInitials: 'RS',
    avatarUrl:      'https://i.pravatar.cc/150?u=rohan-shah',
    eta:            4,
  },
];

// ─── Skeleton screen ──────────────────────────────────────────────────────────
function DriverSkeleton() {
  return (
    <div className="driver-skeleton" aria-label="Finding your driver…" aria-busy="true">
      <div className="driver-skeleton__top">
        <div className="skeleton-block skeleton-avatar" />
        <div className="driver-skeleton__name-col">
          <div className="skeleton-block skeleton-name-line skeleton-name-line--long" />
          <div className="skeleton-block skeleton-name-line skeleton-name-line--medium" />
        </div>
      </div>
      <div className="skeleton-block skeleton-divider-line" />
      <div className="driver-skeleton__bottom">
        <div className="skeleton-block skeleton-meta skeleton-meta--short" />
        <div className="skeleton-block skeleton-meta skeleton-meta--long" />
      </div>
      <div className="skeleton-block skeleton-cta" />
      {/* The shimmer sweep is applied via ::after on .driver-skeleton */}
    </div>
  );
}

// ─── Star rating display ──────────────────────────────────────────────────────
function StarRating({ value }) {
  const stars = Math.round(value * 2) / 2; // nearest 0.5
  return (
    <span className="star-rating" aria-label={`Rated ${value} out of 5`}>
      {[1,2,3,4,5].map((s) => (
        <span
          key={s}
          className={`star-rating__star${s <= Math.floor(stars) ? ' star-rating__star--full' : s - 0.5 === stars ? ' star-rating__star--half' : ''}`}
          aria-hidden="true"
        >★</span>
      ))}
      <span className="star-rating__value">{value.toFixed(2)}</span>
    </span>
  );
}

// ─── Revealed driver card ─────────────────────────────────────────────────────
function DriverCard({ driver, tier, onCancel }) {
  return (
    <div className="driver-card" role="region" aria-label={`Matched driver: ${driver.name} ${driver.surname}`}>

      {/* ── Avatar + identity ────────────────────────────────────────────── */}
      <div className="driver-card__header">
        <div className="driver-card__avatar" aria-hidden="true">
          {driver.avatarInitials}
          <span className="driver-card__avatar-online" aria-hidden="true" />
        </div>
        <div className="driver-card__identity">
          {/* Serif name — the "Alexander" treatment */}
          <h2 className="driver-card__name">
            {driver.name}
            <span className="driver-card__surname">&nbsp;{driver.surname}</span>
          </h2>
          <StarRating value={driver.rating} />
          <span className="driver-card__trips">{driver.trips.toLocaleString()} trips</span>
        </div>
      </div>

      <div className="driver-card__divider" aria-hidden="true" />

      {/* ── Vehicle details ───────────────────────────────────────────────── */}
      <div className="driver-card__vehicle-row">
        <div className="driver-card__vehicle-info">
          <span className="driver-card__vehicle-name">{driver.vehicle}</span>
          <span className="driver-card__plate">{driver.plate}</span>
        </div>
        <div className="driver-card__tier-badge" aria-label={`Tier: ${tier?.label ?? 'Executive'}`}>
          {tier?.label ?? 'EXECUTIVE'}
        </div>
      </div>

      <div className="driver-card__divider" aria-hidden="true" />

      {/* ── ETA row ───────────────────────────────────────────────────────── */}
      <div className="driver-card__eta-row">
        <div className="driver-card__eta-item">
          <span className="driver-card__eta-value">{driver.eta}</span>
          <span className="driver-card__eta-label">min away</span>
        </div>
        <div className="driver-card__eta-divider" aria-hidden="true" />
        <div className="driver-card__eta-item">
          <span className="driver-card__eta-value">₹{tier?.basePrice ?? 280}</span>
          <span className="driver-card__eta-label">confirmed fare</span>
        </div>
      </div>

      {/* ── Cancel CTA ───────────────────────────────────────────────────── */}
      <motion.button
        className="driver-card__cancel-btn"
        onClick={onCancel}
        type="button"
        aria-label="Cancel this ride"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        transition={SPRING_HEAVY}
      >
        Cancel Ride
      </motion.button>

    </div>
  );
}

// ─── Public component ─────────────────────────────────────────────────────────
// Props:
//   tier             {object}       the confirmed vehicle tier (from RideCarousel)
//   onCancel         {() => void}   called when the user cancels
//   onDriverMatched  {(driver) => void}  called ~2 s after card settles → phase 'active'
export default function MatchingOverlay({ tier, onCancel, onDriverMatched }) {
  const [phase, setPhase] = useState('searching'); // 'searching' | 'revealing' | 'matched'
  const [driver, setDriver] = useState(null);

  useEffect(() => {
    // After 3 s, pick a random mock driver and transition to reveal
    const revealTimer = setTimeout(() => {
      const picked = MOCK_DRIVERS[Math.floor(Math.random() * MOCK_DRIVERS.length)];
      setDriver(picked);
      setPhase('revealing');

      // Brief reveal window before the spring-snap card settles
      const settleTimer = setTimeout(() => {
        setPhase('matched');
        // 2 s after card settles, automatically advance to active ride phase
        if (onDriverMatched) {
          const activeTimer = setTimeout(() => onDriverMatched(picked), 2000);
          // Store on the outer closure — no cleanup needed since the component
          // will be unmounted by the parent when the phase changes.
          return () => clearTimeout(activeTimer);
        }
      }, 80);
      return () => clearTimeout(settleTimer);
    }, 3000);

    return () => clearTimeout(revealTimer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <motion.div
      className="matching-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Matching you with a driver"
      {...CINEMATIC_FADE}
    >

      {/* ── Pure-black backdrop ──────────────────────────────────────────── */}
      <motion.div
        className="matching-overlay__backdrop"
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.4 }}
      />

      {/* ── Content well ─────────────────────────────────────────────────── */}
      <div className="matching-overlay__well">

        <AnimatePresence mode="wait">
          {phase === 'searching' && (
            <motion.div
              key="searching"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="matching-overlay__status-text">Finding your driver</p>
              <div className="matching-overlay__dots" aria-hidden="true">
                <span /><span /><span />
              </div>
              <DriverSkeleton />
            </motion.div>
          )}

          {(phase === 'revealing' || phase === 'matched') && driver && (
            <motion.div
              key="matched"
              className={`matching-overlay__card-wrap${phase === 'matched' ? ' matching-overlay__card-wrap--snapped' : ''}`}
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={SPRING_HEAVY}
            >
              <DriverCard driver={driver} tier={tier} onCancel={onCancel} />
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </motion.div>
  );
}
