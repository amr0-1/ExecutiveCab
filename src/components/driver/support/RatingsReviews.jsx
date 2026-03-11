/* ─────────────────────────────────────────────────────
   RatingsReviews
   Champagne-star average + recent passenger feedback
   Premium Executive Ride-Booking · Vantablack / Metal
   ───────────────────────────────────────────────────── */
import { motion, AnimatePresence } from 'framer-motion';
import { X, Star, MessageSquare } from 'lucide-react';
import './RatingsReviews.css';

const HEAVY_SPRING = { damping: 24, stiffness: 130, mass: 1.2 };

/* ── sample data (replace with API) ── */
const MOCK_STATS = {
  average: 4.82,
  total: 1247,
  breakdown: [
    { star: 5, count: 986 },
    { star: 4, count: 178 },
    { star: 3, count: 52 },
    { star: 2, count: 19 },
    { star: 1, count: 12 },
  ],
};

const MOCK_REVIEWS = [
  { id: 1, name: 'Arjun M.', rating: 5, body: 'Extremely professional. Car was spotless and the ride was very smooth.', date: '2 days ago' },
  { id: 2, name: 'Priya S.', rating: 5, body: 'Best executive ride experience. Driver was punctual and courteous.', date: '4 days ago' },
  { id: 3, name: 'Rahul K.', rating: 4, body: 'Great ride overall. Minor delay at pickup but communication was good.', date: '1 week ago' },
  { id: 4, name: 'Sneha D.', rating: 5, body: 'Premium service all the way. Will definitely book again.', date: '1 week ago' },
  { id: 5, name: 'Vikram T.', rating: 3, body: 'Decent ride. Route could have been more optimal.', date: '2 weeks ago' },
];

function StarRow({ rating, size = 14 }) {
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          fill={i <= Math.floor(rating) ? '#c8bfb0' : 'none'}
          className={
            i <= Math.floor(rating)
              ? 'rr__star rr__star--filled'
              : i === Math.ceil(rating) && rating % 1 >= 0.3
              ? 'rr__star rr__star--half'
              : 'rr__star'
          }
        />
      ))}
    </div>
  );
}

export default function RatingsReviews({ open, onClose }) {
  const stats = MOCK_STATS;
  const reviews = MOCK_REVIEWS;
  const maxCount = Math.max(...stats.breakdown.map((b) => b.count), 1);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="rr__overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />

          <motion.div
            className="rr__sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', ...HEAVY_SPRING }}
          >
            <div className="rr__handle" />

            {/* header */}
            <div className="rr__header">
              <span className="rr__title">Ratings & Reviews</span>
              <button className="rr__close-btn" onClick={onClose}>
                <X size={16} />
              </button>
            </div>

            {/* hero score */}
            <div className="rr__hero">
              <motion.span
                className="rr__score"
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', damping: 18, stiffness: 160, delay: 0.1 }}
              >
                {stats.average.toFixed(2)}
              </motion.span>
              <StarRow rating={stats.average} size={22} />
              <span className="rr__total">
                {stats.total.toLocaleString()} ratings
              </span>
            </div>

            {/* bar breakdown */}
            <div className="rr__bars">
              {stats.breakdown.map((b) => (
                <div key={b.star} className="rr__bar-row">
                  <span className="rr__bar-label">{b.star}</span>
                  <div className="rr__bar-track">
                    <motion.div
                      className="rr__bar-fill"
                      initial={{ width: 0 }}
                      animate={{ width: `${(b.count / maxCount) * 100}%` }}
                      transition={{ type: 'spring', damping: 22, stiffness: 100, delay: 0.15 + (5 - b.star) * 0.05 }}
                    />
                  </div>
                  <span className="rr__bar-count">{b.count}</span>
                </div>
              ))}
            </div>

            <div className="rr__divider" />

            {/* reviews */}
            <div className="rr__reviews-header">
              <span className="rr__reviews-title">Recent Feedback</span>
              <MessageSquare size={14} style={{ color: 'rgba(255,255,255,0.3)' }} />
            </div>

            <div className="rr__reviews-list">
              <AnimatePresence>
                {reviews.length === 0 ? (
                  <div className="rr__empty">
                    <Star size={28} />
                    <span className="rr__empty-text">No reviews yet</span>
                  </div>
                ) : (
                  reviews.map((r, idx) => (
                    <motion.div
                      key={r.id}
                      className="rr__review"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ type: 'spring', damping: 26, stiffness: 180, delay: idx * 0.05 }}
                    >
                      <div className="rr__review-top">
                        <div className="rr__reviewer">
                          <div className="rr__reviewer-avatar">
                            {r.name.charAt(0)}
                          </div>
                          <span className="rr__reviewer-name">{r.name}</span>
                        </div>
                        <div className="rr__review-stars">
                          <StarRow rating={r.rating} size={11} />
                        </div>
                      </div>
                      <div className="rr__review-body">{r.body}</div>
                      <div className="rr__review-date">{r.date}</div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
