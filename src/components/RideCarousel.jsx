import { useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import './RideCarousel.css';

export default function RideCarousel({ estimates, onConfirm, onConflict }) {
  const [loading, setLoading] = useState(false);

  const fareInfo = useMemo(() => {
    if (estimates && estimates.length > 0) {
      return {
        price: estimates[0].fare || estimates[0].basePrice || 0,
        eta: estimates[0].eta_minutes || estimates[0].eta || 5,
      };
    }
    return { price: 200, eta: 5 };
  }, [estimates]);

  const handleConfirmClick = useCallback(async () => {
    setLoading(true);
    try {
      await onConfirm?.();
    } catch (err) {
      // If 409 conflict, let the parent handle it
      if (err?.isConflict) {
        if (onConflict) onConflict(err.activeRideId);
      }
    } finally {
      setLoading(false);
    }
  }, [onConfirm, onConflict]);

  return (
    <motion.div
      className="ride-carousel"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 120, mass: 1.2 }}
    >
      <div className="ride-carousel__handle" aria-hidden="true" />

      <p className="ride-carousel__section-label">Confirm Your Ride</p>

      <div className="single-ride-info">
        <div className="single-ride-info__icon">🚗</div>
        <div className="single-ride-info__details">
          <span className="single-ride-info__label">Standard Ride</span>
          <span className="single-ride-info__sublabel">All approved drivers</span>
        </div>
        <div className="single-ride-info__price">
          <span className="single-ride-info__amount">₹{fareInfo.price}</span>
          <span className="single-ride-info__eta">{fareInfo.eta} min away</span>
        </div>
      </div>

      <motion.button
        className="carousel-confirm-btn"
        whileHover={{ scale: loading ? 1 : 1.02 }}
        whileTap={{ scale: loading ? 1 : 0.98 }}
        transition={{ type: 'spring', stiffness: 420, damping: 26 }}
        onClick={handleConfirmClick}
        disabled={loading}
        type="button"
      >
        {loading ? 'Finding Driver...' : `Confirm Ride · ₹${fareInfo.price}`}
      </motion.button>
    </motion.div>
  );
}
