// ═══════════════════════════════════════════════════════════════════════════════
//  RideInProgress.jsx — Floating widget with monospace stats & slide-to-end
// ═══════════════════════════════════════════════════════════════════════════════

import { useRef, useCallback } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import { Square, MapPin } from 'lucide-react';
import './RideInProgress.css';

const SPRING = { type: 'spring', damping: 26, stiffness: 140, mass: 1.2 };
const END_THRESHOLD = 0.78;

export default function RideInProgress({
  visible = false,
  distance = '-- km',
  timeRemaining = '-- min',
  dropoff = '—',
  onEndRide = () => {},
}) {
  const trackRef = useRef(null);
  const knobX = useMotionValue(0);
  const fillWidth = useTransform(knobX, v => v + 52);

  const handleDragEnd = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const maxTravel = track.offsetWidth - 52;
    const ratio = knobX.get() / maxTravel;
    if (ratio >= END_THRESHOLD) {
      knobX.set(maxTravel);
      onEndRide();
    } else {
      knobX.set(0);
    }
  }, [onEndRide, knobX]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="rip"
          initial={{ y: 80, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 80, opacity: 0, scale: 0.95 }}
          transition={SPRING}
        >
          {/* Live indicator */}
          <div className="rip__live">
            <motion.div
              className="rip__live-dot"
              animate={{ opacity: [1, 0.4, 1] }}
              transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
            />
            <span className="rip__live-text">Trip In Progress</span>
          </div>

          {/* Stats */}
          <div className="rip__stats">
            <div className="rip__stat">
              <motion.div
                className="rip__stat-value"
                key={distance}
                initial={{ y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.3 }}
              >
                {distance}
              </motion.div>
              <div className="rip__stat-label">Remaining</div>
            </div>
            <div className="rip__stat-divider" />
            <div className="rip__stat">
              <motion.div
                className="rip__stat-value"
                key={timeRemaining}
                initial={{ y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.3 }}
              >
                {timeRemaining}
              </motion.div>
              <div className="rip__stat-label">ETA</div>
            </div>
          </div>

          {/* Destination */}
          <div className="rip__dest">
            <div className="rip__dest-dot" />
            <div className="rip__dest-text">{dropoff}</div>
          </div>

          {/* Slide to End Ride */}
          <div className="rip__end-track" ref={trackRef}>
            <motion.div className="rip__end-fill" style={{ width: fillWidth }} />
            <div className="rip__end-label">Slide to End Ride</div>
            <motion.div
              className="rip__end-knob"
              drag="x"
              dragConstraints={trackRef}
              dragElastic={0}
              dragMomentum={false}
              style={{ x: knobX }}
              onDragEnd={handleDragEnd}
              whileTap={{ scale: 1.08 }}
              transition={SPRING}
            >
              <Square size={16} strokeWidth={2.5} />
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
