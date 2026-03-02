import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './RideCarousel.css';
import { VEHICLE_TIERS as _TIERS } from '../utils/mockData';

// ─── Vehicle tiers from shared mock data (re-map eta/price for local usage) ────
const VEHICLE_TIERS = _TIERS.map((t) => ({
  ...t,
  // eta in the carousel UI expects a number (minutes); parse from the '5 mins' string
  eta: parseInt(t.eta, 10),
}));

// ─── Odometer face — single digit with Framer Motion slot-machine roll ────────
// The AnimatePresence key change triggers the mechanical-watch complication:
//   old digit exits  →  y: 20, opacity: 0  (drops below center)
//   new digit enters ←  y: -20, opacity: 0  (falls in from above)
function OdometerDigit({ digit }) {
  return (
    <span className="odometer-digit" aria-hidden="true">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={digit}
          className="odometer-digit__face"
          style={{ top: 0 }}
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0,   opacity: 1 }}
          exit={{    y:  20, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 22 }}
        >
          {digit}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function OdometerPrice({ price }) {
  const formatted = String(price);
  return (
    <span className="odometer-price">
      <span className="odometer-currency">₹</span>
      {formatted.split('').map((ch, i) => (
        /\d/.test(ch)
          ? <OdometerDigit key={i} digit={ch} />
          : <span key={i} className="odometer-digit odometer-digit--static">{ch}</span>
      ))}
    </span>
  );
}

// ─── Single vehicle card ──────────────────────────────────────────────────────
function VehicleCard({ tier, isActive, onClick }) {
  return (
    <motion.button
      className={`vehicle-card${isActive ? ' vehicle-card--active' : ''}`}
      onClick={onClick}
      aria-pressed={isActive}
      aria-label={`Select ${tier.label} ride for ₹${tier.basePrice}`}
      type="button"
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 420, damping: 26 }}
    >
      <div className="vehicle-card__icon" aria-hidden="true">{tier.icon}</div>
      <div className="vehicle-card__body">
        <span className="vehicle-card__label">{tier.label}</span>
        <span className="vehicle-card__sublabel">{tier.sublabel}</span>
      </div>
      <div className="vehicle-card__price-col">
        <OdometerPrice price={tier.basePrice} />
        <span className="vehicle-card__eta">{tier.eta} min</span>
      </div>
    </motion.button>
  );
}

// ─── Public component ─────────────────────────────────────────────────────────
// Props:
//   onSelect     {(tier) => void}   called when user changes selection
//   onConfirm    {(tier) => void}   called when "Confirm Ride" is pressed
export default function RideCarousel({ onSelect, onConfirm }) {
  const [activeIndex, setActiveIndex] = useState(1); // default: Executive
  const startXRef = useRef(null);
  const carouselRef = useRef(null);

  const activeTier = VEHICLE_TIERS[activeIndex];

  const navigate = useCallback((delta) => {
    setActiveIndex((prev) => {
      const next = Math.max(0, Math.min(VEHICLE_TIERS.length - 1, prev + delta));
      onSelect?.(VEHICLE_TIERS[next]);
      return next;
    });
  }, [onSelect]);

  // ── Touch swipe support ───────────────────────────────────────────────────
  function handleTouchStart(e) {
    startXRef.current = e.touches[0].clientX;
  }
  function handleTouchEnd(e) {
    if (startXRef.current === null) return;
    const delta = startXRef.current - e.changedTouches[0].clientX;
    if (Math.abs(delta) > 40) navigate(delta > 0 ? 1 : -1);
    startXRef.current = null;
  }

  // ── Mouse drag support for desktop ───────────────────────────────────────
  function handleMouseDown(e) {
    startXRef.current = e.clientX;
  }
  function handleMouseUp(e) {
    if (startXRef.current === null) return;
    const delta = startXRef.current - e.clientX;
    if (Math.abs(delta) > 40) navigate(delta > 0 ? 1 : -1);
    startXRef.current = null;
  }

  function handleConfirmClick() {
    onConfirm?.(activeTier);
  }

  return (
    // Spring physics: the heavy glass panel snaps up from off-screen
    <motion.div
      className="ride-carousel"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 120, mass: 1.2 }}
    >

      {/* ── Drag handle ─────────────────────────────────────────────────── */}
      <div className="ride-carousel__handle" aria-hidden="true" />

      {/* ── Section label ────────────────────────────────────────────────── */}
      <p className="ride-carousel__section-label">Select Vehicle</p>

      {/* ── Card track ───────────────────────────────────────────────────── */}
      <div
        ref={carouselRef}
        className="ride-carousel__track"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        role="listbox"
        aria-label="Vehicle tier selection"
      >
        {VEHICLE_TIERS.map((tier, i) => (
          <div
            key={tier.id}
            className={`ride-carousel__slot${i === activeIndex ? ' ride-carousel__slot--active' : ''}`}
            role="option"
            aria-selected={i === activeIndex}
          >
            <VehicleCard
              tier={tier}
              isActive={i === activeIndex}
              onClick={() => {
                setActiveIndex(i);
                onSelect?.(tier);
              }}
            />
          </div>
        ))}
      </div>

      {/* ── Pip indicator ────────────────────────────────────────────────── */}
      <div className="ride-carousel__pips" aria-hidden="true">
        {VEHICLE_TIERS.map((_, i) => (
          <span
            key={i}
            className={`ride-carousel__pip${i === activeIndex ? ' ride-carousel__pip--active' : ''}`}
          />
        ))}
      </div>

      {/* ── Confirm CTA ──────────────────────────────────────────────────── */}
      {/* Matte Platinum button — spring stiffness gives machined-haptic feel */}
      <motion.button
        className="carousel-confirm-btn"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 420, damping: 26 }}
        onClick={handleConfirmClick}
        aria-label={`Confirm ${activeTier.label} ride for ₹${activeTier.basePrice}`}
        type="button"
      >
        Confirm&nbsp;Ride&nbsp;·&nbsp;<span className="carousel-confirm-btn__price" aria-hidden="true">
          ₹{activeTier.basePrice}
        </span>
      </motion.button>

    </motion.div>
  );
}
