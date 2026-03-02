import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ToastContext } from './ToastContext';

/* ─── Framer presets ───────────────────────────────────────────────────────── */
const SPRING_HEAVY = { type: 'spring', stiffness: 300, damping: 28 };

const TOAST_VARIANTS = {
  hidden:  { opacity: 0, y: -60, scale: 0.92 },
  visible: { opacity: 1, y: 0,   scale: 1, transition: SPRING_HEAVY },
  exit:    { opacity: 0, y: -40, scale: 0.95, transition: { duration: 0.25, ease: 'easeIn' } },
};

/* ─── Context ──────────────────────────────────────────────────────────────── */

/* ─── Border color per type ────────────────────────────────────────────────── */
function borderForType(type) {
  switch (type) {
    case 'warning': return 'rgba(247, 231, 206, 0.45)'; // Champagne
    case 'success': return 'rgba(229, 228, 226, 0.45)'; // Platinum
    default:        return 'rgba(255, 255, 255, 0.15)';  // Neutral
  }
}

function iconForType(type) {
  switch (type) {
    case 'warning': return '⚠';
    case 'success': return '✓';
    default:        return 'ℹ';
  }
}

/* ─── Single toast chip ────────────────────────────────────────────────────── */
function ToastChip({ toast, onDismiss }) {
  return (
    <motion.div
      layout
      variants={TOAST_VARIANTS}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="w-full max-w-105 pointer-events-auto cursor-pointer"
      onClick={() => onDismiss(toast.id)}
      role="alert"
    >
      <div
        className="flex items-center gap-3 px-5 py-3.5 rounded-2xl backdrop-blur-md"
        style={{
          background: 'rgba(0, 0, 0, 0.65)',
          border: `1px solid ${borderForType(toast.type)}`,
          boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
        }}
      >
        <span className="text-base shrink-0" aria-hidden="true">
          {iconForType(toast.type)}
        </span>
        <span className="font-sans text-sm font-medium text-white/80 tracking-wide flex-1">
          {toast.message}
        </span>
      </div>
    </motion.div>
  );
}

/* ─── Provider ─────────────────────────────────────────────────────────────── */
export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(({ message, type = 'info', duration = 3500 }) => {
    const id = ++idRef.current;
    setToasts((prev) => [...prev, { id, message, type }]);
    if (duration > 0) {
      setTimeout(() => dismiss(id), duration);
    }
  }, [dismiss]);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* ── Toast viewport — top-center, above everything ─────────────── */}
      <div
        className="fixed top-6 left-1/2 -translate-x-1/2 z-9999 flex flex-col items-center gap-3 pointer-events-none"
        style={{ width: '100%', maxWidth: 440, padding: '0 10px' }}
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((t) => (
            <ToastChip key={t.id} toast={t} onDismiss={dismiss} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
