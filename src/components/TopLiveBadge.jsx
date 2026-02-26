import { motion, AnimatePresence } from 'framer-motion';
import './TopLiveBadge.css';

// ─── Slot-machine digit — Framer Motion mechanical watch complication ─────────
// AnimatePresence key change drives the animation:
//   old digit exits  →  y: 20, opacity: 0   (drops out below)
//   new digit enters ←  y: -20, opacity: 0  (arrives from above)
// initial={false} prevents animation on first mount so numbers just appear.
function SlotDigit({ digit }) {
  return (
    <span className="slot-digit" aria-hidden="true">
      <AnimatePresence initial={false}>
        <motion.span
          key={digit}
          className="slot-digit__face"
          style={{ top: 0 }}
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0,   opacity: 1 }}
          exit={{    y:  20, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          {digit}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

// ─── Render a string like "12" as individual SlotDigit columns ───────────────
function SlotNumber({ value, unit }) {
  const str = String(value);
  return (
    <span className="slot-number">
      {str.split('').map((ch, i) => (
        /\d/.test(ch)
          ? <SlotDigit key={i} digit={ch} />
          : <span key={i} className="slot-digit slot-digit--static">{ch}</span>
      ))}
      {unit && <span className="slot-unit">{unit}</span>}
    </span>
  );
}

// ─── Public component ─────────────────────────────────────────────────────────
// Props:
//   etaMinutes  {number}  e.g. 12
//   distanceKm  {number}  e.g. 3.4
export default function TopLiveBadge({ etaMinutes = 8, distanceKm = 2.4 }) {
  return (
    <div className="top-live-badge" role="status" aria-live="polite">
      {/* Pulsing live dot */}
      <span className="top-live-badge__dot" aria-hidden="true" />

      <div className="top-live-badge__segment">
        <span className="top-live-badge__label">ETA</span>
        <SlotNumber value={etaMinutes} unit="min" />
      </div>

      <div className="top-live-badge__divider" aria-hidden="true" />

      <div className="top-live-badge__segment">
        <span className="top-live-badge__label">DISTANCE</span>
        {/* Render decimal number — split on "." to keep dot static */}
        <SlotNumber value={String(distanceKm.toFixed(1))} unit="km" />
      </div>

      {/* Screen-reader only full text */}
      <span className="sr-only">
        ETA {etaMinutes} minutes, {distanceKm.toFixed(1)} kilometres
      </span>
    </div>
  );
}
