// ═══════════════════════════════════════════════════════════════════════════════
//  TimeoutWarningModal.jsx — Ghost Ride Timeout Confirmation
//
//  Smoked Glass confirmation modal shown when no drivers accept within 60s.
//  Displays a 60-second countdown with Keep Searching / Cancel options.
//
//  Aesthetic: Vantablack + Smoked Glass overlay + JetBrains Mono countdown
// ═══════════════════════════════════════════════════════════════════════════════

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './TimeoutWarningModal.css';

const SPRING = { type: 'spring', damping: 22, stiffness: 160, mass: 1.0 };

export default function TimeoutWarningModal({
  visible = false,
  expiresAt = null,
  onKeepSearching = () => {},
  onCancel = () => {},
}) {
  const [countdown, setCountdown] = useState(60);

  useEffect(() => {
    if (!visible) {
      setCountdown(60);
      return;
    }

    if (expiresAt) {
      const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setCountdown(remaining);
    }

    const id = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          onCancel();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [visible, expiresAt, onCancel]);

  const handleKeepSearching = useCallback(() => {
    onKeepSearching();
  }, [onKeepSearching]);

  const handleCancel = useCallback(() => {
    onCancel();
  }, [onCancel]);

  return (
    <AnimatePresence>
      {visible && (
        <>
          {/* Scrim */}
          <motion.div
            className="twm-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          />

          {/* Modal — Smoked Glass */}
          <motion.div
            className="twm"
            initial={{ scale: 0.92, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 20 }}
            transition={SPRING}
            role="dialog"
            aria-modal="true"
            aria-labelledby="twm-title"
            aria-describedby="twm-desc"
          >
            {/* Warning indicator */}
            <div className="twm__icon" aria-hidden="true">
              <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
                <circle cx="20" cy="20" r="18" stroke="rgba(200,191,176,0.4)" strokeWidth="2" />
                <path
                  d="M20 10L30 28H10L20 10Z"
                  stroke="rgba(200,191,176,0.6)"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                  fill="none"
                />
                <line x1="20" y1="16" x2="20" y2="22" stroke="rgba(200,191,176,0.8)" strokeWidth="2" strokeLinecap="round" />
                <circle cx="20" cy="25" r="1.5" fill="rgba(200,191,176,0.8)" />
              </svg>
            </div>

            {/* Title */}
            <h2 className="twm__title" id="twm-title">No Drivers Nearby</h2>

            {/* Description */}
            <p className="twm__desc" id="twm-desc">
              We couldn't find available drivers in your area. Keep searching or cancel the request.
            </p>

            {/* Countdown */}
            <div className="twm__countdown" aria-live="polite" aria-atomic="true">
              <span className="twm__countdown-label">Auto-cancels in</span>
              <span className="twm__countdown-value">
                {String(countdown).padStart(2, '0')}
              </span>
              <span className="twm__countdown-unit">sec</span>
            </div>

            {/* Actions */}
            <div className="twm__actions">
              <motion.button
                className="twm__btn twm__btn--cancel"
                onClick={handleCancel}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={SPRING}
              >
                Cancel Request
              </motion.button>
              <motion.button
                className="twm__btn twm__btn--continue"
                onClick={handleKeepSearching}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={SPRING}
              >
                Keep Searching
              </motion.button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
