// ═══════════════════════════════════════════════════════════════════════════════
//  PickupConfirmation.jsx — "Arrived" button morphing into "Start Trip" slider
// ═══════════════════════════════════════════════════════════════════════════════

import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import { MapPin, ChevronRight } from 'lucide-react';
import './PickupConfirmation.css';

const SPRING = { type: 'spring', damping: 26, stiffness: 140, mass: 1.2 };
const SLIDER_COMPLETE_THRESHOLD = 0.78;

export default function PickupConfirmation({
  visible = false,
  passengerName = 'Passenger',
  pickupNote = '',
  onArrived = () => {},
  onStartTrip = () => {},
}) {
  const [phase, setPhase] = useState('arriving'); // 'arriving' | 'arrived'
  const trackRef = useRef(null);
  const sliderX = useMotionValue(0);

  const initial = passengerName.charAt(0).toUpperCase();

  const handleArrived = useCallback(() => {
    setPhase('arrived');
    onArrived();
  }, [onArrived]);

  // Slider drag logic
  const handleDragEnd = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const maxTravel = track.offsetWidth - 62; // knob + padding
    const ratio = sliderX.get() / maxTravel;
    if (ratio >= SLIDER_COMPLETE_THRESHOLD) {
      sliderX.set(maxTravel);
      onStartTrip();
    } else {
      sliderX.set(0);
    }
  }, [onStartTrip, sliderX]);

  // Fill width follows knob
  const fillWidth = useTransform(sliderX, v => v + 62);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="pkc"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={SPRING}
        >
          <div className="pkc__drag-handle" />

          {/* Status */}
          <div className="pkc__status">
            <motion.div
              className="pkc__status-dot"
              animate={{ scale: [1, 1.3, 1] }}
              transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
            />
            <span className="pkc__status-text">
              {phase === 'arriving' ? 'Approaching pickup' : 'At pickup location'}
            </span>
          </div>

          {/* Passenger */}
          <div className="pkc__pax">
            <div className="pkc__pax-avatar">{initial}</div>
            <div>
              <div className="pkc__pax-name">{passengerName}</div>
              {pickupNote && <div className="pkc__pax-note">{pickupNote}</div>}
            </div>
          </div>

          <AnimatePresence mode="wait">
            {phase === 'arriving' ? (
              /* ── Arrived button ── */
              <motion.button
                key="arrived-btn"
                className="pkc__arrived-btn"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={SPRING}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleArrived}
              >
                <MapPin size={16} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 8 }} />
                I've Arrived
              </motion.button>
            ) : (
              /* ── Start Trip slider ── */
              <motion.div
                key="slider"
                className="pkc__slider-track"
                ref={trackRef}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={SPRING}
              >
                <motion.div
                  className="pkc__slider-fill"
                  style={{ width: fillWidth }}
                />
                <div className="pkc__slider-label">Slide to Start Trip</div>
                <motion.div
                  className="pkc__slider-knob"
                  drag="x"
                  dragConstraints={trackRef}
                  dragElastic={0}
                  dragMomentum={false}
                  style={{ x: sliderX }}
                  onDragEnd={handleDragEnd}
                  whileTap={{ scale: 1.06 }}
                  transition={SPRING}
                >
                  <ChevronRight size={22} strokeWidth={2.5} />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
