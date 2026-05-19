// ═══════════════════════════════════════════════════════════════════════════════
//  CancelConfirmModal.jsx — Smoked Glass Cancel Confirmation
//
//  Triggered when user clicks "Cancel Ride" during active journey.
//  Uses single .cancel-overlay (position:fixed + flex centering) to ESCAPE
//  parent transform stacking-context traps from the map/WebGL canvas.
//
//  Aesthetic: Vantablack + Smoked Glass + Champagne accents
// ═══════════════════════════════════════════════════════════════════════════════

import { useCallback } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import './CancelConfirmModal.css';

const SPRING = { type: 'spring', damping: 22, stiffness: 160, mass: 1.0 };

export default function CancelConfirmModal({
  visible = false,
  onConfirm,
  onCancel,
  loading = false,
}) {
  const handleConfirm = useCallback(() => {
    if (onConfirm) onConfirm();
  }, [onConfirm]);

  const handleCancel = useCallback(() => {
    if (onCancel) onCancel();
  }, [onCancel]);

  if (!visible) return null;

  return (
    <>
      {/* Single overlay — escapes parent transform traps */}
      <motion.div
        className="cancel-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={handleCancel}
      >
        {/* Modal card — flex-centered inside the overlay */}
        <motion.div
          className="cancel-modal-card"
          initial={{ scale: 0.92, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 20 }}
          transition={SPRING}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="ccm-title"
          aria-describedby="ccm-desc"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close button */}
          <motion.button
            className="ccm__close"
            onClick={handleCancel}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            transition={SPRING}
            aria-label="Close"
          >
            <X size={18} />
          </motion.button>

          {/* Warning icon */}
          <div className="ccm__icon" aria-hidden="true">
            <AlertTriangle size={28} strokeWidth={1.5} />
          </div>

          {/* Title */}
          <h2 className="ccm__title" id="ccm-title">
            Cancel Ride?
          </h2>

          {/* Description */}
          <p className="ccm__desc" id="ccm-desc">
            Are you sure you want to cancel this ride? This action cannot be undone.
          </p>

          {/* Actions */}
          <div className="ccm__actions">
            <motion.button
              className="ccm__btn ccm__btn--secondary"
              onClick={handleCancel}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              transition={SPRING}
            >
              Keep Ride
            </motion.button>
            <motion.button
              className="ccm__btn ccm__btn--danger"
              onClick={handleConfirm}
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              transition={SPRING}
            >
              {loading ? (
                <>
                  <span className="ccm__spinner" aria-hidden="true" />
                  <span>Cancelling...</span>
                </>
              ) : (
                <span>Yes, Cancel</span>
              )}
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </>
  );
}
