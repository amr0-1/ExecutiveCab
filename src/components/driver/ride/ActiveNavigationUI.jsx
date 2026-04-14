// ═══════════════════════════════════════════════════════════════════════════════
//  ActiveNavigationUI.jsx — Top ETA strip + bottom passenger contact overlay
// ═══════════════════════════════════════════════════════════════════════════════

import { motion, AnimatePresence } from 'framer-motion';
import {
  CornerUpRight, CornerUpLeft, ArrowUp, ArrowRight, ArrowLeft,
  RotateCcw, Phone, MessageSquare, Navigation,
} from 'lucide-react';
import './ActiveNavigationUI.css';

const SPRING = { type: 'spring', damping: 26, stiffness: 140, mass: 1.2 };

// Map Mapbox Directions step modifier → Lucide icon
const TURN_ICONS = {
  left:          CornerUpLeft,
  'sharp left':  CornerUpLeft,
  'slight left': CornerUpLeft,
  right:         CornerUpRight,
  'sharp right': CornerUpRight,
  'slight right':CornerUpRight,
  straight:      ArrowUp,
  uturn:         RotateCcw,
};

export default function ActiveNavigationUI({
  visible = false,
  eta = '-- min',
  distance = '-- km',
  instruction = 'Calculating route…',
  turnModifier = '',
  passengerName = 'Passenger',
  dropoff = '—',
  onCall = () => {},
  onChat = () => {},
}) {
  const initial = passengerName.charAt(0).toUpperCase();
  const TurnIcon = TURN_ICONS[turnModifier] || CornerUpRight;

  // Monospace style for live data values
  const monoStyle = { fontFamily: "'JetBrains Mono', monospace" };

  return (
    <AnimatePresence>
      {visible && (
        <>
          {/* ── Floating ETA panel (top-right) ── */}
          <motion.div
            className="anu-top"
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 100, opacity: 0 }}
            transition={SPRING}
          >
            <div className="anu-top__row">
              <div className="anu-top__turn-icon">
                <TurnIcon size={20} strokeWidth={2.2} />
              </div>
              <div className="anu-top__details">
                <motion.div
                  className="anu-top__instruction"
                  key={instruction}
                  initial={{ y: 8, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  {instruction}
                </motion.div>
                <div className="anu-top__meta">
                  <span className="anu-top__eta">
                    ETA{' '}
                    <motion.span
                      className="anu-top__eta-value"
                      key={eta}
                      initial={{ y: -10, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ duration: 0.3 }}
                      style={monoStyle}
                    >
                      {eta}
                    </motion.span>
                  </span>
                  <span className="anu-top__dist">
                    DIST{' '}
                    <motion.span
                      className="anu-top__dist-value"
                      key={distance}
                      initial={{ y: -10, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ duration: 0.3 }}
                      style={monoStyle}
                    >
                      {distance}
                    </motion.span>
                  </span>
                </div>
              </div>
              <motion.div
                style={{
                  width: 32, height: 32, borderRadius: 8,
                  background: 'rgba(200,191,176,0.08)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'rgba(200,191,176,0.6)',
                }}
                whileTap={{ scale: 0.92 }}
              >
                <Navigation size={16} />
              </motion.div>
            </div>
          </motion.div>

          {/* ── Floating contact panel (bottom-right) ── */}
          <motion.div
            className="anu-bottom"
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 100, opacity: 0 }}
            transition={SPRING}
          >
            <div className="anu-bottom__pax-row">
              <div className="anu-bottom__pax-avatar">{initial}</div>
              <div className="anu-bottom__pax-info">
                <div className="anu-bottom__pax-name">{passengerName}</div>
                <div className="anu-bottom__pax-label">Passenger</div>
              </div>
            </div>

            <div className="anu-bottom__contact">
              <motion.button
                className="anu-bottom__btn"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING}
                onClick={onCall}
              >
                <Phone size={15} /> Call
              </motion.button>
              <motion.button
                className="anu-bottom__btn"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING}
                onClick={onChat}
              >
                <MessageSquare size={15} /> Chat
              </motion.button>
            </div>

            <div className="anu-bottom__dest">
              <div className="anu-bottom__dest-dot" />
              <div className="anu-bottom__dest-text">{dropoff}</div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
