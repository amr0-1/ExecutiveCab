// ═══════════════════════════════════════════════════════════════════════════════
//  RideCompletionSheet.jsx — Fare breakdown + champagne star rating selector
// ═══════════════════════════════════════════════════════════════════════════════

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star } from 'lucide-react';
import { formatINR } from '../../../utils/currency';
import './RideCompletionSheet.css';

const SPRING = { type: 'spring', damping: 26, stiffness: 140, mass: 1.2 };
const STAR_COUNT = 5;

export default function RideCompletionSheet({
  visible = false,
  trip = null,
  onSubmit = () => {},
}) {
  const [rating, setRating] = useState(0);
  const [hoverStar, setHoverStar] = useState(0);

  const handleSubmit = useCallback(() => {
    onSubmit({ rating });
  }, [rating, onSubmit]);

  if (!trip) return null;

  const {
    passengerName = 'Passenger',
    distance = '0 km',
    duration = '0 min',
    baseFare = 0,
    distanceCharge = 0,
    timeCharge = 0,
    platformFee = 0,
    total = 0,
  } = trip;

  const fareLines = [
    { label: 'Base fare', value: baseFare },
    { label: 'Distance charge', value: distanceCharge },
    { label: 'Time charge', value: timeCharge },
    { label: 'Platform fee', value: platformFee },
  ];

  return (
    <AnimatePresence>
      {visible && (
        <>
          {/* Scrim */}
          <motion.div
            className="rcs-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          />

          {/* Sheet */}
          <motion.div
            className="rcs"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={SPRING}
          >
            <div className="rcs__drag-handle" />

            {/* Header */}
            <div className="rcs__header">
              <motion.div
                className="rcs__title"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, ...SPRING }}
              >
                Ride Complete
              </motion.div>
              <div className="rcs__subtitle">Trip with {passengerName}</div>
            </div>

            {/* Trip stats */}
            <motion.div
              className="rcs__trip-stats"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, ...SPRING }}
            >
              <div className="rcs__trip-stat">
                <div className="rcs__trip-stat-value">{distance}</div>
                <div className="rcs__trip-stat-label">Distance</div>
              </div>
              <div className="rcs__trip-stat">
                <div className="rcs__trip-stat-value">{duration}</div>
                <div className="rcs__trip-stat-label">Duration</div>
              </div>
            </motion.div>

            {/* Fare breakdown */}
            <motion.div
              className="rcs__fare-block"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, ...SPRING }}
            >
              {fareLines.map(({ label, value }) => (
                <div key={label} className="rcs__fare-row">
                  <span className="rcs__fare-label">{label}</span>
                  <span className="rcs__fare-value">{formatINR(value)}</span>
                </div>
              ))}
              <div className="rcs__fare-total">
                <span className="rcs__fare-total-label">Total</span>
                <span className="rcs__fare-total-value">{formatINR(total)}</span>
              </div>
            </motion.div>

            {/* Star rating */}
            <motion.div
              className="rcs__rating"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.32, ...SPRING }}
            >
              <div className="rcs__rating-label">Rate Passenger</div>
              <div
                className="rcs__stars"
                onMouseLeave={() => setHoverStar(0)}
              >
                {Array.from({ length: STAR_COUNT }, (_, i) => {
                  const starIndex = i + 1;
                  const isActive = starIndex <= rating;
                  const isHover = starIndex <= hoverStar && !isActive;
                  return (
                    <motion.div
                      key={starIndex}
                      className={`rcs__star${isActive ? ' rcs__star--active' : ''}${isHover ? ' rcs__star--hover' : ''}`}
                      whileHover={{ scale: 1.18 }}
                      whileTap={{ scale: 0.9 }}
                      onMouseEnter={() => setHoverStar(starIndex)}
                      onClick={() => setRating(starIndex)}
                      transition={SPRING}
                    >
                      <Star
                        size={32}
                        fill={isActive ? 'rgba(200,191,176,0.9)' : 'none'}
                        strokeWidth={isActive ? 0 : 1.5}
                      />
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>

            {/* Done */}
            <motion.button
              className="rcs__done-btn"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.38, ...SPRING }}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleSubmit}
            >
              Done
            </motion.button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
