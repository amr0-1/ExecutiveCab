import { useState, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './RideCarousel.css';
import { VEHICLE_TIERS as DEFAULT_TIERS } from '../store/useRideStore';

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
      <span className="odometer-currency">\u20B9</span>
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
  // Parse eta from string or use number directly
  const etaMinutes = typeof tier.eta === 'string'
    ? parseInt(tier.eta, 10)
    : (tier.eta_minutes || tier.eta || 5);

  return (
    <motion.button
      className={`vehicle-card${isActive ? ' vehicle-card--active' : ''}`}
      onClick={onClick}
      aria-pressed={isActive}
      aria-label={`Select ${tier.label} ride for \u20B9${tier.basePrice || tier.fare}`}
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
        <OdometerPrice price={tier.basePrice || tier.fare} />
        <span className="vehicle-card__eta">{etaMinutes} min</span>
      </div>
    </motion.button>
  );
}

// ─── Public component ─────────────────────────────────────────────────────────
// Props:
//   estimates    {Array}           — fare estimates from API (optional, falls back to defaults)
//   onSelect     {(tier) => void}  — called when user changes selection
//   onConfirm    {(tier) => void}  — called when "Confirm Ride" is pressed
export default function RideCarousel({ estimates, onSelect, onConfirm }) {
  const [activeIndex, setActiveIndex] = useState(1); // default: Executive
  const startXRef = useRef(null);
  const carouselRef = useRef(null);

  // Use API estimates if available, otherwise use defaults with placeholder prices
  const vehicleTiers = useMemo(() => {
    if (estimates && estimates.length > 0) {
      return estimates.map((est) => ({
        ...est,
        // Ensure all required fields are present
        basePrice: est.fare || est.basePrice,
        eta: est.eta_minutes || est.eta,
      }));
    }

    // Fallback to default tiers with estimated prices based on distance
    return DEFAULT_TIERS.map((t, i) => ({
      ...t,
      basePrice: [180, 280, 450][i], // Default prices
      eta: [3, 5, 8][i],
    }));
  }, [estimates]);

  const activeTier = vehicleTiers[activeIndex] || vehicleTiers[0];

  const navigate = useCallback((delta) => {
    setActiveIndex((prev) => {
      const next = Math.max(0, Math.min(vehicleTiers.length - 1, prev + delta));
      onSelect?.(vehicleTiers[next]);
      return next;
    });
  }, [onSelect, vehicleTiers]);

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
        {vehicleTiers.map((tier, i) => (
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
        {vehicleTiers.map((_, i) => (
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
        aria-label={`Confirm ${activeTier.label} ride for \u20B9${activeTier.basePrice || activeTier.fare}`}
        type="button"
      >
        Confirm&nbsp;Ride&nbsp;\u00B7&nbsp;<span className="carousel-confirm-btn__price" aria-hidden="true">
          \u20B9{activeTier.basePrice || activeTier.fare}
        </span>
      </motion.button>

    </motion.div>
  );
}
