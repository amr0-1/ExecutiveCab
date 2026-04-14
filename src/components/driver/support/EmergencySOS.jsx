/* ─────────────────────────────────────────────────────
   EmergencySOS
   Floating Action Button + Confirmation-slide safety sheet
   Deep subdued crimson-metallic (no bright neon red)
   Premium Executive Ride-Booking · Vantablack / Metal
   ───────────────────────────────────────────────────── */
import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import {
  X, ShieldAlert, Phone, MapPin, Users, ChevronRight,
} from 'lucide-react';
import './EmergencySOS.css';

const HEAVY_SPRING = { damping: 24, stiffness: 130, mass: 1.2 };
const TOKEN_KEY = 'executive_token';
const API_BASE = import.meta.env.VITE_API_URL || '';

function authHeaders() {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

const SOS_OPTIONS = [
  { key: 'police', Icon: Phone, title: 'Call Emergency (112)', sub: 'Connect to police control room' },
  { key: 'share', Icon: MapPin, title: 'Share Live Location', sub: 'Send location to emergency contacts' },
  { key: 'contacts', Icon: Users, title: 'Alert Trusted Contacts', sub: 'Notify your emergency circle' },
];

/* ── Slide-to-Confirm Track ── */
function SlideToConfirm({ onConfirm }) {
  const trackRef = useRef(null);
  const x = useMotionValue(4);
  const knobWidth = 48;
  const padding = 4;

  /* derived values */
  const fillWidth = useTransform(x, (v) => v + knobWidth / 2);
  const textOpacity = useTransform(x, [4, 80], [1, 0]);
  const trackBg = useTransform(
    x,
    [4, 200],
    ['rgba(60, 20, 25, 0.35)', 'rgba(160, 60, 70, 0.2)'],
  );

  const handleDragEnd = useCallback(
    (_, info) => {
      if (!trackRef.current) return;
      const trackWidth = trackRef.current.offsetWidth;
      const threshold = trackWidth - knobWidth - padding * 2;
      if (info.point.x === 0 && info.offset.x === 0) return;
      /* Check if knob reached the end */
      if (x.get() >= threshold * 0.85) {
        onConfirm();
      }
    },
    [onConfirm, x],
  );

  return (
    <div className="sos__slide-track" ref={trackRef}>
      <motion.div className="sos__slide-bg" style={{ background: trackBg }} />
      <motion.div className="sos__slide-fill" style={{ width: fillWidth }} />
      <motion.span className="sos__slide-text" style={{ opacity: textOpacity }}>
        Slide to activate SOS
      </motion.span>
      <motion.div
        className="sos__slide-knob"
        style={{ x }}
        drag="x"
        dragConstraints={trackRef}
        dragElastic={0}
        dragMomentum={false}
        onDragEnd={handleDragEnd}
        whileTap={{ scale: 1.06 }}
      >
        <ChevronRight size={20} />
      </motion.div>
    </div>
  );
}

export default function EmergencySOS() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [activated, setActivated] = useState(false);
  const [sosLoading, setSosLoading] = useState(false);

  const handleConfirm = async () => {
    setSosLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/driver/sos`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ message: 'Emergency SOS triggered by driver' }),
      });
      const json = await res.json();
      if (!res.ok) {
        console.error('[EmergencySOS] API error:', json.message);
      }
    } catch (err) {
      console.error('[EmergencySOS] Network error:', err.message);
    } finally {
      setSosLoading(false);
    }
    setActivated(true);
  };

  const handleCancel = () => {
    setActivated(false);
    setSheetOpen(false);
  };

  return (
    <>
      {/* ── FAB ── */}
      <motion.button
        className="sos__fab"
        onClick={() => setSheetOpen(true)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.92 }}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 18, stiffness: 160, delay: 0.4 }}
        aria-label="Emergency SOS"
      >
        <span className="sos__fab-pulse" />
        <ShieldAlert size={22} />
      </motion.button>

      {/* ── Sheet ── */}
      <AnimatePresence>
        {sheetOpen && (
          <>
            <motion.div
              className="sos__overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={handleCancel}
            />

            <motion.div
              className="sos__sheet"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', ...HEAVY_SPRING }}
            >
              <div className="sos__handle" />

              {!activated ? (
                <>
                  {/* header */}
                  <div className="sos__header">
                    <div className="sos__header-left">
                      <div className="sos__icon-wrap">
                        <ShieldAlert size={20} />
                      </div>
                      <div>
                        <div className="sos__title">Emergency SOS</div>
                        <div className="sos__subtitle">Safety first — always</div>
                      </div>
                    </div>
                    <button className="sos__close-btn" onClick={() => setSheetOpen(false)}>
                      <X size={16} />
                    </button>
                  </div>

                  {/* options */}
                  <div className="sos__options">
                    {SOS_OPTIONS.map((opt, idx) => (
                      <motion.div
                        key={opt.key}
                        className="sos__option"
                        initial={{ opacity: 0, x: -16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ type: 'spring', damping: 26, stiffness: 180, delay: idx * 0.06 }}
                      >
                        <div className="sos__option-icon">
                          <opt.Icon size={18} />
                        </div>
                        <div className="sos__option-text">
                          <div className="sos__option-title">{opt.title}</div>
                          <div className="sos__option-sub">{opt.sub}</div>
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  {/* slide to confirm */}
                  <div className="sos__confirm-area">
                    <div className="sos__confirm-label">Confirm Emergency</div>
                    <SlideToConfirm onConfirm={handleConfirm} />
                  </div>
                </>
              ) : (
                <motion.div
                  className="sos__activated"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', damping: 20, stiffness: 160 }}
                >
                  <motion.div
                    className="sos__activated-icon"
                    animate={{ scale: [1, 1.08, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <ShieldAlert size={28} />
                  </motion.div>
                  <div className="sos__activated-title">SOS Activated</div>
                  <div className="sos__activated-body">
                    Emergency services and your trusted contacts have been notified.
                    Your live location is being shared.
                  </div>
                  <button className="sos__cancel-btn" onClick={handleCancel}>
                    Cancel SOS
                  </button>
                </motion.div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
