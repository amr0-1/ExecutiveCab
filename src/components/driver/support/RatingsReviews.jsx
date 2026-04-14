/* ─────────────────────────────────────────────────────
   RatingsReviews
   Champagne-star average + recent passenger feedback
   Premium Executive Ride-Booking · Vantablack / Metal
   ───────────────────────────────────────────────────── */
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Star, MessageSquare, Loader } from 'lucide-react';
import './RatingsReviews.css';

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

function formatRelativeTime(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(diff / 3600000);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(diff / 86400000);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function RatingsReviews({ open, onClose }) {
  const [stats, setStats] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRatings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Get user ID from stored profile
      const profileRes = await fetch(`${API_BASE}/api/profile`, {
        headers: authHeaders(),
      });
      const profileJson = await profileRes.json();
      if (!profileRes.ok) throw new Error(profileJson.message || 'Failed to fetch profile');
      const userId = profileJson.user?._id || profileJson._id;

      const res = await fetch(`${API_BASE}/api/ratings/${userId}`, {
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to fetch ratings');

      setStats(json.stats);
      setReviews(json.reviews || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) fetchRatings();
  }, [open, fetchRatings]);

  // Build breakdown array for the bar chart
  const breakdown = stats
    ? [5, 4, 3, 2, 1].map((star) => ({
        star,
        count: stats.breakdown?.[star] ?? 0,
      }))
    : [];
  const maxCount = Math.max(...breakdown.map((b) => b.count), 1);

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

            {/* Loading state */}
            {loading && (
              <div className="rr__loading">
                <Loader size={24} className="rr__spinner" />
                <span>Loading ratings…</span>
              </div>
            )}

            {/* Error state */}
            {error && !loading && (
              <div className="rr__error">
                <span>{error}</span>
                <button className="rr__retry-btn" onClick={fetchRatings}>Retry</button>
              </div>
            )}

            {/* Content */}
            {!loading && !error && (
              <>
                {/* hero score */}
                <div className="rr__hero">
                  <motion.span
                    className="rr__score"
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', damping: 18, stiffness: 160, delay: 0.1 }}
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    {(stats?.averageRating ?? 5.0).toFixed(2)}
                  </motion.span>
                  <StarRow rating={stats?.averageRating ?? 5} size={22} />
                  <span className="rr__total" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                    {(stats?.totalRatings ?? 0).toLocaleString()} ratings
                  </span>
                </div>

                {/* bar breakdown */}
                <div className="rr__bars">
                  {breakdown.map((b) => (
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
                      <span className="rr__bar-count" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                        {b.count}
                      </span>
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
                          key={r._id || idx}
                          className="rr__review"
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ type: 'spring', damping: 26, stiffness: 180, delay: idx * 0.05 }}
                        >
                          <div className="rr__review-top">
                            <div className="rr__reviewer">
                              <div className="rr__reviewer-avatar">
                                {(r.reviewer?.name || 'P').charAt(0)}
                              </div>
                              <span className="rr__reviewer-name">
                                {r.reviewer?.name || 'Passenger'}
                              </span>
                            </div>
                            <div className="rr__review-stars">
                              <StarRow rating={r.score || 5} size={11} />
                            </div>
                          </div>
                          <div className="rr__review-body">{r.comment || 'No comment'}</div>
                          <div className="rr__review-date">
                            {r.createdAt ? formatRelativeTime(r.createdAt) : ''}
                          </div>
                        </motion.div>
                      ))
                    )}
                  </AnimatePresence>
                </div>
              </>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
