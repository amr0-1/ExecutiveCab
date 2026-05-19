// ═══════════════════════════════════════════════════════════════════════════════
//  PostRideRating.jsx — Smoked Glass Post-Ride Rating Screen
//
//  Triggered when ride status changes to 'completed'.
//  Allows passenger to rate the driver (1-5 stars) and submit feedback.
//  Includes inline "Report Issue" button to launch ComplaintModal.
//
//  Aesthetic: Vantablack + Smoked Glass + Champagne star icons + JetBrains Mono
//
//  CRITICAL: Uses .rating-overlay (position:fixed + flex centering) to ESCAPE
//  parent transform stacking-context traps from the map/WebGL canvas.
// ═══════════════════════════════════════════════════════════════════════════════

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Send, SkipForward } from 'lucide-react';
import ComplaintModal from './ComplaintModal';
import './PostRideRating.css';

const SPRING = { type: 'spring', damping: 22, stiffness: 160, mass: 1.0 };

function StarRating({ value, onChange, interactive = true }) {
  return (
    <div className="prr-stars" role={interactive ? 'radiogroup' : 'img'} aria-label={`Rating: ${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <motion.button
          key={star}
          type="button"
          className={`prr-star-btn${star <= value ? ' prr-star-btn--active' : ''}`}
          onClick={() => interactive && onChange?.(star)}
          whileHover={interactive ? { scale: 1.15 } : {}}
          whileTap={interactive ? { scale: 0.9 } : {}}
          transition={SPRING}
          aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
          aria-pressed={star <= value}
          disabled={!interactive}
        >
          <Star
            size={36}
            fill={star <= value ? 'currentColor' : 'none'}
            strokeWidth={1.5}
          />
        </motion.button>
      ))}
    </div>
  );
}

export default function PostRideRating({
  visible = false,
  driver = null,
  ride = null,
  onSubmit,
  onSkip,
  loading = false,
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [showComplaint, setShowComplaint] = useState(false);

  const driverName = driver?.name || 'Your Driver';
  const driverSurname = driver?.surname || '';
  const vehicleModel = driver?.vehicle?.model
    ? `${driver.vehicle.make || ''} ${driver.vehicle.model}`.trim()
    : 'Vehicle';
  const licensePlate = driver?.vehicle?.license_plate || '—';
  const estimatedFare = ride?.estimated_fare || ride?.final_fare || 0;

  const handleSubmit = useCallback(() => {
    if (rating === 0) return;
    if (onSubmit) {
      onSubmit({ score: rating, comment: comment.trim() });
    }
    setRating(0);
    setComment('');
  }, [rating, comment, onSubmit]);

  const handleSkip = useCallback(() => {
    if (onSkip) onSkip();
    setRating(0);
    setComment('');
  }, [onSkip]);

  if (!visible) return null;

  return (
    <AnimatePresence>
      {/* Single overlay div — escapes parent transform traps */}
      <motion.div
        className="rating-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
      >
        {/* Modal card — flex-centered inside the overlay */}
        <motion.div
          className="rating-modal-card"
          initial={{ scale: 0.9, opacity: 0, y: 30 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 30 }}
          transition={SPRING}
          role="dialog"
          aria-modal="true"
          aria-labelledby="prr-title"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Completion badge */}
          <div className="prr__badge" aria-hidden="true">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              <circle cx="24" cy="24" r="22" stroke="rgba(200,191,176,0.3)" strokeWidth="2" />
              <circle cx="24" cy="24" r="16" fill="rgba(200,191,176,0.08)" />
              <path
                d="M16 24L21 29L32 18"
                stroke="rgba(200,191,176,0.9)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <h2 className="prr__title" id="prr-title">Ride Complete</h2>
          <p className="prr__subtitle">How was your trip with {driverName}?</p>

          {/* Driver info */}
          <div className="prr__driver-card">
            <div className="prr__driver-avatar">
              {driverName.charAt(0).toUpperCase()}
            </div>
            <div className="prr__driver-info">
              <span className="prr__driver-name">
                {driverName} {driverSurname}
              </span>
              <span className="prr__driver-vehicle font-mono">{vehicleModel}</span>
              <span className="prr__driver-plate font-mono">{licensePlate}</span>
            </div>
          </div>

          {/* Fare */}
          <div className="prr__fare">
            <span className="prr__fare-label">FARE</span>
            <span className="prr__fare-value">₹{estimatedFare.toLocaleString('en-IN')}</span>
          </div>

          {/* Star rating */}
          <div className="prr__rating-section">
            <StarRating value={rating} onChange={setRating} interactive />
            {rating > 0 && (
              <motion.span
                className="prr__rating-text"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                {rating === 5 ? 'Excellent!' :
                 rating === 4 ? 'Very Good' :
                 rating === 3 ? 'Good' :
                 rating === 2 ? 'Fair' : 'Poor'}
              </motion.span>
            )}
          </div>

          {/* Feedback comment */}
          <div className="prr__comment-section">
            <textarea
              className="prr__comment-input"
              placeholder="Share your experience (optional)"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={500}
              rows={3}
              aria-label="Additional feedback"
            />
            <span className="prr__comment-counter">{comment.length}/500</span>
          </div>

          {/* Actions — Skip / Submit row + Report Issue */}
          <div className="prr__actions">
            <div className="prr__actions-row">
              <motion.button
                className="prr__btn prr__btn--skip"
                onClick={handleSkip}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={SPRING}
                disabled={loading}
              >
                <SkipForward size={16} />
                <span>Skip</span>
              </motion.button>
              <motion.button
                className="prr__btn prr__btn--submit"
                onClick={handleSubmit}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={SPRING}
                disabled={rating === 0 || loading}
              >
                {loading ? (
                  <>
                    <span className="prr__spinner" aria-hidden="true" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    <span>Submit Rating</span>
                  </>
                )}
              </motion.button>
            </div>

            {/* Report Issue — launches ComplaintModal from within the rating screen */}
            <motion.button
              className="prr__btn--report"
              onClick={() => setShowComplaint(true)}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              transition={SPRING}
            >
              <span className="prr__report-dot" />
              <span>REPORT ISSUE</span>
            </motion.button>
          </div>
        </motion.div>
      </motion.div>

      {/* Complaint Modal — triggered from within the Rating screen */}
      {showComplaint && (
        <ComplaintModal
          isOpen={showComplaint}
          onClose={() => setShowComplaint(false)}
          rideId={ride?._id}
          rideInfo={ride}
        />
      )}
    </AnimatePresence>
  );
}
