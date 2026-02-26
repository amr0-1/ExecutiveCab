import { useState, useEffect, useCallback, useReducer } from 'react';
import { motion } from 'framer-motion';
import './ActiveJourneyTracker.css';
import TopLiveBadge from './TopLiveBadge';

// ─── Slot-digit re-export for countdown display ───────────────────────────────
// We reuse the same mechanical digit from TopLiveBadge's internals by importing
// the SlotNumber sub-component pattern inline here.

function slotReducer(state, action) {
  switch (action.type) {
    case 'START':
      return { current: action.next, previous: state.current, animating: true };
    case 'DONE':
      return { ...state, previous: null, animating: false };
    default:
      return state;
  }
}

function SlotDigit({ digit }) {
  const [state, dispatch] = useReducer(slotReducer, {
    current: digit, previous: null, animating: false,
  });
  const { current, previous, animating } = state;

  useEffect(() => {
    if (digit === current) return;
    dispatch({ type: 'START', next: digit });
    const t = setTimeout(() => dispatch({ type: 'DONE' }), 320);
    return () => clearTimeout(t);
  }, [digit]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <span className="ajt-slot-digit" aria-hidden="true">
      {animating && previous !== null && (
        <span key={`out-${previous}`} className="ajt-slot-digit__face ajt-slot-digit__face--out">
          {previous}
        </span>
      )}
      <span key={`in-${digit}-${animating}`} className={`ajt-slot-digit__face ajt-slot-digit__face--in${animating ? ' ajt-slot-digit__face--in-active' : ''}`}>
        {current}
      </span>
    </span>
  );
}

function SlotNumber({ value, unit }) {
  return (
    <span className="ajt-slot-number">
      {String(value).split('').map((ch, i) =>
        /\d/.test(ch)
          ? <SlotDigit key={i} digit={ch} />
          : <span key={i} className="ajt-slot-digit ajt-slot-digit--static">{ch}</span>
      )}
      {unit && <span className="ajt-slot-unit">{unit}</span>}
    </span>
  );
}

// ─── Icon-only action button ───────────────────────────────────────────────────
function ActionButton({ icon, label, variant, onClick }) {
  return (
    <button
      className={`ajt-action${variant ? ` ajt-action--${variant}` : ''}`}
      onClick={onClick}
      type="button"
      aria-label={label}
      title={label}
    >
      <span className="ajt-action__icon" aria-hidden="true">{icon}</span>
      <span className="ajt-action__label">{label}</span>
    </button>
  );
}

// ─── Journey phase status headline ────────────────────────────────────────────
// journeyPhase: 'arriving' | 'onboard'
function StatusHeadline({ journeyPhase, etaMinutes }) {
  if (journeyPhase === 'arriving') {
    return (
      <div className="ajt-status">
        <span className="ajt-status__text">Driver arriving in</span>
        <SlotNumber value={etaMinutes} unit="min" />
      </div>
    );
  }
  return (
    <div className="ajt-status">
      <span className="ajt-status__text ajt-status__text--onboard">
        Heading to destination
      </span>
    </div>
  );
}

// ─── Driver identity strip ────────────────────────────────────────────────────
function DriverIdentity({ driver }) {
  return (
    <div className="ajt-driver">
      <div className="ajt-driver__avatar" aria-hidden="true">
        {driver.avatarInitials}
        <span className="ajt-driver__online-dot" aria-hidden="true" />
      </div>
      <div className="ajt-driver__info">
        <span className="ajt-driver__name">{driver.name} {driver.surname}</span>
        <span className="ajt-driver__vehicle">{driver.vehicle}</span>
        <span className="ajt-driver__plate">{driver.plate}</span>
      </div>
      <div className="ajt-driver__rating" aria-label={`Rated ${driver.rating}`}>
        <span className="ajt-driver__rating-star" aria-hidden="true">★</span>
        <span className="ajt-driver__rating-value">{driver.rating.toFixed(2)}</span>
      </div>
    </div>
  );
}

// ─── Mock ETA countdown ───────────────────────────────────────────────────────
function useCountdown(initialMinutes) {
  const [seconds, setSeconds] = useState(initialMinutes * 60);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [seconds]);

  const displayMinutes = Math.ceil(seconds / 60);
  return seconds <= 0 ? 0 : displayMinutes;
}

// ─── Public component ─────────────────────────────────────────────────────────
// Props:
//   driver        { id, name, surname, vehicle, plate, avatarInitials, rating, eta }
//   tier          { label, basePrice }
//   onCancel      () => void
//   onShareETA    () => void  (optional)
export default function ActiveJourneyTracker({ driver, tier, onCancel, onShareETA }) {
  // journeyPhase simulates: first the driver approaches, then you're onboard
  const [journeyPhase, setJourneyPhase] = useState('arriving');
  // collapsed = true → panel slides to a 60px peek strip so the map is visible
  const [collapsed, setCollapsed] = useState(false);

  // Countdown from driver ETA
  const etaMinutes = useCountdown(driver?.eta ?? 5);

  // When countdown hits 0 → transition to onboard
  useEffect(() => {
    if (etaMinutes === 0 && journeyPhase === 'arriving') {
      const t = setTimeout(() => setJourneyPhase('onboard'), 600);
      return () => clearTimeout(t);
    }
  }, [etaMinutes, journeyPhase]);

  const handleCall = useCallback(() => {
    // In production: initiate tel: link or WebRTC
    alert(`Calling ${driver?.name}…`);
  }, [driver]);

  const handleMessage = useCallback(() => {
    alert(`Opening chat with ${driver?.name}…`);
  }, [driver]);

  const handleShare = useCallback(() => {
    if (onShareETA) onShareETA();
    else alert('ETA sharing link copied to clipboard.');
  }, [onShareETA]);

  if (!driver) return null;

  return (
    <motion.div
      className="ajt"
      role="region"
      aria-label="Active journey status"
      initial={{ y: '100%' }}
      animate={{ y: collapsed ? 'calc(100% - 60px)' : 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >

      {/* ── Drag handle — click to collapse / expand ───────────────── */}
      <div
        className="ajt__handle"
        onClick={() => setCollapsed(c => !c)}
        role="button"
        aria-label={collapsed ? 'Expand journey panel' : 'Collapse journey panel'}
        aria-expanded={!collapsed}
        style={{ cursor: 'pointer' }}
      />
      {/* Chevron indicator */}
      <svg
        width="12" height="7" viewBox="0 0 12 7" fill="none"
        style={{
          display: 'block',
          margin: '-6px auto 4px',
          transform: collapsed ? 'rotate(180deg)' : 'rotate(0deg)',
          transition: 'transform 240ms ease',
          opacity: 0.4,
          cursor: 'pointer',
        }}
        onClick={() => setCollapsed(c => !c)}
        aria-hidden="true"
      >
        <path d="M1 1L6 6L11 1" stroke="rgba(255,255,255,0.85)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      {/* ── Live status headline ────────────────────────────────────────── */}
      <StatusHeadline journeyPhase={journeyPhase} etaMinutes={etaMinutes} />

      {/* ── Route progress bar ─────────────────────────────────────────── */}
      <div className="ajt__progress-track" aria-hidden="true">
        <div
          className="ajt__progress-fill"
          style={{
            // Animate from 0→100% inversely as countdown elapses
            width: journeyPhase === 'onboard'
              ? '100%'
              : `${Math.max(4, ((((driver?.eta ?? 5) * 60) - (etaMinutes * 60)) / ((driver?.eta ?? 5) * 60)) * 100)}%`,
          }}
        />
      </div>

      {/* ── Driver identity ─────────────────────────────────────────────── */}
      <DriverIdentity driver={driver} />

      <div className="ajt__divider" aria-hidden="true" />

      {/* ── Quick action buttons ────────────────────────────────────────── */}
      <div className="ajt__actions" role="toolbar" aria-label="Journey quick actions">
        <ActionButton
          icon="📞"
          label="Call Driver"
          onClick={handleCall}
        />
        <ActionButton
          icon="💬"
          label="Message"
          onClick={handleMessage}
        />
        <ActionButton
          icon="📍"
          label="Share ETA"
          onClick={handleShare}
        />
        <ActionButton
          icon="✕"
          label="Cancel Ride"
          variant="cancel"
          onClick={onCancel}
        />
      </div>

      {/* ── Fare + tier strip ──────────────────────────────────────────── */}
      <div className="ajt__fare-strip" aria-label={`Confirmed fare: ₹${tier?.basePrice ?? 180}`}>
        <span className="ajt__fare-label">CONFIRMED FARE</span>
        <span className="ajt__fare-value">₹{tier?.basePrice ?? 180}</span>
        <span className="ajt__tier-badge">{tier?.label ?? 'EXECUTIVE'}</span>
      </div>

    </motion.div>
  );
}
