import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './MatchingOverlay.css';
import socketService from '../services/socketService';
import { rideActions } from '../store/useRideStore';

// ─── Framer presets — cinematic + heavy spring ────────────────────────────────
const CINEMATIC_FADE = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit:    { opacity: 0, y: -10 },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
};
const SPRING_HEAVY = { type: 'spring', damping: 25, stiffness: 120, mass: 1.2 };

const MATCH_TIMEOUT_MS = 60000; // 60 seconds max wait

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
  const initials = (driver.name || 'D')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('');
  const vehicle = driver.vehicle || {};
  const vehicleName = vehicle.make && vehicle.model
    ? `${vehicle.make} ${vehicle.model}`
    : vehicle.model || 'Executive Vehicle';
  const plate = vehicle.license_plate || '—';
  const rating = driver.rating ?? 5.0;
  const trips = driver.totalTrips ?? 0;

  return (
    <div className="driver-card" role="region" aria-label={`Matched driver: ${driver.name}`}>

      {/* ── Avatar + identity ────────────────────────────────────────────── */}
      <div className="driver-card__header">
        <div className="driver-card__avatar" aria-hidden="true">
          {driver.profilePhoto ? (
            <img
              src={driver.profilePhoto}
              alt={driver.name}
              style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
            />
          ) : (
            initials
          )}
          <span className="driver-card__avatar-online" aria-hidden="true" />
        </div>
        <div className="driver-card__identity">
          <h2 className="driver-card__name">{driver.name}</h2>
          <StarRating value={rating} />
          <span className="driver-card__trips">{trips.toLocaleString()} trips</span>
        </div>
      </div>

      <div className="driver-card__divider" aria-hidden="true" />

      {/* ── Vehicle details ───────────────────────────────────────────────── */}
      <div className="driver-card__vehicle-row">
        <div className="driver-card__vehicle-info">
          <span className="driver-card__vehicle-name" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{vehicleName}</span>
          <span className="driver-card__plate" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{plate}</span>
        </div>
        <div className="driver-card__tier-badge" aria-label={`Tier: ${tier?.label ?? 'Executive'}`}>
          {tier?.label ?? 'EXECUTIVE'}
        </div>
      </div>

      <div className="driver-card__divider" aria-hidden="true" />

      {/* ── ETA row ───────────────────────────────────────────────────────── */}
      <div className="driver-card__eta-row">
        <div className="driver-card__eta-item">
          <span className="driver-card__eta-value">~5</span>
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
//   rideId           {string}       the ride _id to listen for match events
//   onCancel         {() => void}   called when the user cancels
//   onDriverMatched  {(driver) => void}  called when driver accepts → phase 'active'
export default function MatchingOverlay({ tier, rideId, onCancel, onDriverMatched }) {
  const [phase, setPhase] = useState('searching'); // 'searching' | 'revealing' | 'matched' | 'timeout'
  const [driver, setDriver] = useState(null);

  useEffect(() => {
    // ── Listen for real ride:matched event ────────────────────────────────
    const unsubMatch = socketService.onRideMatched((data) => {
      // Accept matched event if it matches our ride (or any if rideId is missing)
      if (rideId && data.rideId !== rideId) return;

      setDriver(data.driver);
      
      // HYDRATE GLOBAL STORE
      rideActions.setActiveRide({ ...data.ride, driver: data.driver });
      
      setPhase('revealing');

      // Brief reveal window before the spring-snap card settles
      const settleTimer = setTimeout(() => {
        setPhase('matched');
        // 2 s after card settles, automatically advance to active ride phase
        if (onDriverMatched) {
          const activeTimer = setTimeout(() => onDriverMatched(data.driver), 2000);
          return () => clearTimeout(activeTimer);
        }
      }, 80);
      return () => clearTimeout(settleTimer);
    });

    // ── Also connect to ride room if we have a rideId ──────────────────────
    if (rideId) {
      socketService.joinRide(rideId);
    }

    // ── Timeout fallback — no match within 60s ────────────────────────────
    const timeoutId = setTimeout(() => {
      if (phase === 'searching') {
        setPhase('timeout');
      }
    }, MATCH_TIMEOUT_MS);

    return () => {
      unsubMatch();
      clearTimeout(timeoutId);
      if (rideId) {
        socketService.leaveRide(rideId);
      }
    };
  }, [rideId]); // eslint-disable-line react-hooks/exhaustive-deps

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

          {phase === 'timeout' && (
            <motion.div
              key="timeout"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              style={{ textAlign: 'center' }}
            >
              <p className="matching-overlay__status-text">No drivers available nearby</p>
              <p style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: '12px',
                color: 'rgba(200,191,176,0.5)',
                marginTop: '8px',
                letterSpacing: '0.02em',
              }}>
                All drivers are currently busy. Please try again shortly.
              </p>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '20px' }}>
                <motion.button
                  className="driver-card__cancel-btn"
                  onClick={() => {
                    setPhase('searching');
                    // Reset timeout
                    setTimeout(() => {
                      if (phase === 'searching') setPhase('timeout');
                    }, MATCH_TIMEOUT_MS);
                  }}
                  type="button"
                  style={{ flex: 'none', width: 'auto', padding: '10px 24px' }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING_HEAVY}
                >
                  Retry
                </motion.button>
                <motion.button
                  className="driver-card__cancel-btn"
                  onClick={onCancel}
                  type="button"
                  style={{ flex: 'none', width: 'auto', padding: '10px 24px' }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING_HEAVY}
                >
                  Cancel Ride
                </motion.button>
              </div>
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
