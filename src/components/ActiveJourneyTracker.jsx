import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './ActiveJourneyTracker.css';
import TopLiveBadge from './TopLiveBadge';
import { useToast } from './useToast';
import ChatInterface from './ChatInterface';
import ShareETASheet from './ShareETASheet';

// ─── Heavy spring preset for weighted metallic snap ─────────────────────────────────
const SPRING_HEAVY = { type: 'spring', damping: 25, stiffness: 120, mass: 1.2 };

// ─── Slot-digit for countdown display — Framer Motion mechanical watch complication ───
function SlotDigit({ digit }) {
  return (
    <span className="ajt-slot-digit" aria-hidden="true">
      <AnimatePresence mode="popLayout">
        <motion.span
          key={digit}
          className="ajt-slot-digit__face ajt-slot-digit__face--in"
          initial={{ y: -18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 18, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 22 }}
        >
          {digit}
        </motion.span>
      </AnimatePresence>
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
    <motion.button
      className={`ajt-action${variant ? ` ajt-action--${variant}` : ''}`}
      onClick={onClick}
      type="button"
      aria-label={label}
      title={label}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={SPRING_HEAVY}
    >
      <span className="ajt-action__icon" aria-hidden="true">{icon}</span>
      <span className="ajt-action__label">{label}</span>
    </motion.button>
  );
}

// ─── Journey phase status headline ────────────────────────────────────────────
// journeyPhase: 'arriving' | 'onboard'
function StatusHeadline({ journeyPhase, etaMinutes }) {
  if (journeyPhase === 'arrived') {
    return (
      <div className="ajt-status">
        <span className="ajt-status__text ajt-status__text--onboard" style={{ color: '#4ADE80' }}>
          Driver has arrived
        </span>
      </div>
    );
  }
  if (journeyPhase === 'arriving') {
    return (
      <div className="ajt-status">
        <span className="ajt-status__text">Driver en route to you</span>
        <SlotNumber value={etaMinutes} unit="min" />
      </div>
    );
  }
  if (journeyPhase === 'completed') {
    return (
      <div className="ajt-status">
        <span className="ajt-status__text ajt-status__text--onboard" style={{ color: '#4ADE80' }}>
          You have arrived
        </span>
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

// ─── Driver identity strip (clickable — opens DriverInfoSheet) ────────────────
function DriverIdentity({ driver, onTap }) {
  return (
    <motion.div
      className="ajt-driver"
      onClick={onTap}
      role="button"
      tabIndex={0}
      aria-label={`View driver info for ${driver.name} ${driver.surname}`}
      style={{ cursor: 'pointer' }}
      whileHover={{ backgroundColor: 'rgba(255,255,255,0.04)' }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.15 }}
    >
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
    </motion.div>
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
export default function ActiveJourneyTracker({ driver, tier, onCancel, onDriverTap, onShareETA, currentCoord, nextCoord, journeyLeg }) {
  // journeyPhase derives from journeyLeg prop (2-leg system) or falls back to countdown
  const [localPhase, setLocalPhase] = useState('arriving');
  // collapsed = true → panel slides to a 60px peek strip so the map is visible
  const [collapsed, setCollapsed] = useState(false);
  // Chat & Share panels
  const [chatOpen, setChatOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const { showToast } = useToast();

  // Countdown from driver ETA
  const etaMinutes = useCountdown(driver?.eta ?? 5);

  // Sync localPhase with journeyLeg prop from the 2-leg map system
  useEffect(() => {
    if (journeyLeg === 'enroute') setLocalPhase('arriving');
    else if (journeyLeg === 'inprogress') setLocalPhase('onboard');
    else if (journeyLeg === 'completed') setLocalPhase('completed');
  }, [journeyLeg]);

  // Fallback: When countdown hits 0 and no leg transition happened → 'arrived' briefly
  useEffect(() => {
    if (etaMinutes === 0 && localPhase === 'arriving' && !journeyLeg) {
      const t = setTimeout(() => setLocalPhase('onboard'), 600);
      return () => clearTimeout(t);
    }
  }, [etaMinutes, localPhase, journeyLeg]);

  // Derive the actual journeyPhase for display
  const journeyPhase = localPhase;

  const handleCall = useCallback(() => {
    const phoneNumber = '+91 98765 43210';
    navigator.clipboard.writeText(phoneNumber).then(() => {
      showToast({ message: `Number Copied: ${phoneNumber}`, type: 'success' });
    }).catch(() => {
      showToast({ message: 'Failed to copy number', type: 'warning' });
    });
  }, [showToast]);

  const handleMessage = useCallback(() => {
    setChatOpen(true);
  }, []);

  const handleShare = useCallback(() => {
    setShareOpen(true);
  }, []);

  if (!driver) return null;

  return (
    <motion.div
      className="ajt"
      role="region"
      aria-label="Active journey status"
      initial={{ y: '100%' }}
      animate={{ y: collapsed ? 'calc(100% - 60px)' : 0 }}
      transition={SPRING_HEAVY}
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
      <DriverIdentity driver={driver} onTap={onDriverTap} />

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
      {/* ── Chat overlay ───────────────────────────────────────────────────── */}
      <AnimatePresence>
        {chatOpen && (
          <ChatInterface
            driverName={`${driver?.name} ${driver?.surname ?? ''}`}
            onClose={() => setChatOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* ── Share ETA overlay ──────────────────────────────────────────────── */}
      <AnimatePresence>
        {shareOpen && (
          <ShareETASheet
            etaMinutes={etaMinutes}
            driverName={`${driver?.name} ${driver?.surname ?? ''}`}
            onClose={() => setShareOpen(false)}
            onShare={(method) => {
              setShareOpen(false);
              showToast({ message: 'ETA copied to clipboard!', type: 'success' });
            }}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
