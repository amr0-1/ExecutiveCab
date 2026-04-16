// ═══════════════════════════════════════════════════════════════════════════════
//  GhostRideConflictModal.jsx — Smoked Glass Escape Modal
//
//  Triggered when the backend returns 409 Conflict (active ride already exists).
//  Provides a direct path to the Profile/History page for manual resolution.
//
//  Aesthetic: Vantablack + Smoked Glass + Champagne accents + JetBrains Mono
// ═══════════════════════════════════════════════════════════════════════════════

import { useCallback } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Clock, ArrowRight } from 'lucide-react';
import './GhostRideConflictModal.css';

const SPRING = { type: 'spring', damping: 22, stiffness: 160, mass: 1.0 };

export default function GhostRideConflictModal({ visible = false, rideId = null, onClose }) {
  const navigate = useNavigate();

  const handleManageRide = useCallback(() => {
    navigate('/profile', { state: { highlightActiveRide: true } });
    if (onClose) onClose();
  }, [navigate, onClose]);

  const handleDismiss = useCallback(() => {
    if (onClose) onClose();
  }, [onClose]);

  if (!visible) return null;

  return (
    <>
      {/* Scrim */}
      <motion.div
        className="grcm-scrim"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={handleDismiss}
      />

      {/* Modal — Smoked Glass */}
      <motion.div
        className="grcm"
        initial={{ scale: 0.92, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.92, opacity: 0, y: 20 }}
        transition={SPRING}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="grcm-title"
        aria-describedby="grcm-desc"
      >
        {/* Warning icon */}
        <div className="grcm__icon" aria-hidden="true">
          <AlertTriangle size={28} strokeWidth={1.5} />
        </div>

        {/* Status indicator */}
        <div className="grcm__status" aria-hidden="true">
          <span className="grcm__status-dot" />
          <span className="grcm__status-text">ACTIVE RIDE DETECTED</span>
        </div>

        {/* Title */}
        <h2 className="grcm__title" id="grcm-title">
          Pending Ride Found
        </h2>

        {/* Description */}
        <p className="grcm__desc" id="grcm-desc">
          An active ride is already in progress from a previous session. 
          Please manage it before requesting a new one.
        </p>

        {/* Ride ID (if available) */}
        {rideId && (
          <div className="grcm__ride-id">
            <span className="grcm__ride-id-label">Ride ID</span>
            <span className="grcm__ride-id-value">
              {String(rideId).slice(-8).toUpperCase()}
            </span>
          </div>
        )}

        {/* Actions */}
        <div className="grcm__actions">
          <motion.button
            className="grcm__btn grcm__btn--secondary"
            onClick={handleDismiss}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={SPRING}
          >
            Dismiss
          </motion.button>
          <motion.button
            className="grcm__btn grcm__btn--primary"
            onClick={handleManageRide}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={SPRING}
          >
            <span>Manage Ride</span>
            <ArrowRight size={14} />
          </motion.button>
        </div>
      </motion.div>
    </>
  );
}
