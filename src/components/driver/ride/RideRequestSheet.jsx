// ═══════════════════════════════════════════════════════════════════════════════
//  RideRequestSheet.jsx — Bottom-sheet ride request with countdown & Accept/Reject
// ═══════════════════════════════════════════════════════════════════════════════

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Navigation, Star } from 'lucide-react';
import { formatINR } from '../../../utils/currency';
import './RideRequestSheet.css';

const SPRING = { type: 'spring', damping: 26, stiffness: 140, mass: 1.2 };
const COUNTDOWN_SECONDS = 20;
const RING_RADIUS = 34;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function RideRequestSheet({
  request = null,
  onAccept = () => {},
  onReject = () => {},
}) {
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const [visible, setVisible] = useState(false);

  // Reset countdown whenever a new request arrives
  useEffect(() => {
    if (!request) { setVisible(false); return; }
    setVisible(true);
    setCountdown(COUNTDOWN_SECONDS);
  }, [request]);

  // Tick timer
  useEffect(() => {
    if (!visible) return;
    if (countdown <= 0) { handleReject(); return; }
    const id = setInterval(() => setCountdown(p => p - 1), 1000);
    return () => clearInterval(id);
  }, [visible, countdown]);

  const handleAccept = useCallback(() => {
    setVisible(false);
    onAccept(request);
  }, [request, onAccept]);

  const handleReject = useCallback(() => {
    setVisible(false);
    onReject(request);
  }, [request, onReject]);

  if (!request) return null;

  const {
    passengerName = 'Passenger',
    passengerRating = 4.8,
    pickup = '—',
    dropoff = '—',
    distance = '0 km',
    duration = '0 min',
    fare = 0,
  } = request;

  const initial = passengerName.charAt(0).toUpperCase();
  const progress = countdown / COUNTDOWN_SECONDS;
  const dashOffset = RING_CIRCUMFERENCE * (1 - progress);
  const isUrgent = countdown <= 5;

  return (
    <AnimatePresence>
      {visible && (
        <>
          {/* Scrim */}
          <motion.div
            className="rrs-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={handleReject}
          />

          {/* Sheet — floating command panel */}
          <motion.div
            className="rrs"
            initial={{ x: 100, opacity: 0, scale: 0.95 }}
            animate={{ x: 0, opacity: 1, scale: 1 }}
            exit={{ x: 100, opacity: 0, scale: 0.95 }}
            transition={SPRING}
          >
            {/* Timer ring */}
            <div className="rrs__timer-ring">
              <svg width="80" height="80" viewBox="0 0 80 80">
                <circle
                  cx="40" cy="40" r={RING_RADIUS}
                  fill="none"
                  stroke="rgba(200,191,176,0.1)"
                  strokeWidth="4"
                />
                <motion.circle
                  cx="40" cy="40" r={RING_RADIUS}
                  fill="none"
                  stroke={isUrgent ? 'rgba(255,60,40,0.85)' : 'rgba(200,191,176,0.7)'}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 40 40)"
                  transition={{ duration: 0.4, ease: 'linear' }}
                />
              </svg>
              <span className={`rrs__timer-label${isUrgent ? ' rrs__timer-label--urgent' : ''}`}>
                {String(countdown).padStart(2, '0')}
              </span>
            </div>

            {/* Passenger */}
            <div className="rrs__pax">
              <div className="rrs__pax-avatar">{initial}</div>
              <div>
                <div className="rrs__pax-name">{passengerName}</div>
                <div className="rrs__pax-rating">
                  <Star size={10} style={{ display: 'inline', verticalAlign: '-1px', marginRight: 3, opacity: 0.7 }} />
                  {passengerRating.toFixed(1)}
                </div>
              </div>
            </div>

            {/* Route */}
            <div className="rrs__route">
              <div className="rrs__route-line" />
              <div className="rrs__route-dot rrs__route-dot--pickup" />
              <div className="rrs__route-dot rrs__route-dot--drop" />

              <div className="rrs__route-point">
                <div className="rrs__route-tag">Pickup</div>
                <div className="rrs__route-addr">{pickup}</div>
              </div>
              <div className="rrs__route-point" style={{ marginTop: 10 }}>
                <div className="rrs__route-tag">Drop-off</div>
                <div className="rrs__route-addr">{dropoff}</div>
              </div>
            </div>

            {/* Stats */}
            <div className="rrs__stats">
              <div className="rrs__stat">
                <div className="rrs__stat-value">{distance}</div>
                <div className="rrs__stat-label">Distance</div>
              </div>
              <div className="rrs__stat">
                <div className="rrs__stat-value">{duration}</div>
                <div className="rrs__stat-label">Duration</div>
              </div>
              <div className="rrs__stat">
                <div className="rrs__stat-value">{formatINR(fare)}</div>
                <div className="rrs__stat-label">Fare</div>
              </div>
            </div>

            {/* Actions */}
            <div className="rrs__actions">
              <motion.button
                className="rrs__btn rrs__btn--reject"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING}
                onClick={handleReject}
              >
                Reject
              </motion.button>
              <motion.button
                className="rrs__btn rrs__btn--accept"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={SPRING}
                onClick={handleAccept}
              >
                Accept Ride
              </motion.button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
