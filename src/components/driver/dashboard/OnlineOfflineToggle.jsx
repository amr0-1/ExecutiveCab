import { useState } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import './OnlineOfflineToggle.css';

const HEAVY_SPRING = { damping: 22, stiffness: 140, mass: 1.4 };
const TOKEN_KEY = 'executive_token';

export default function OnlineOfflineToggle({ isOnline, onToggle }) {
  const [pressed, setPressed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const x = useMotionValue(isOnline ? 52 : 0);
  const trackBg = useTransform(
    x,
    [0, 52],
    ['rgba(120,115,108,0.35)', 'rgba(200,191,176,0.25)']
  );
  const knobShadow = useTransform(
    x,
    [0, 52],
    [
      '0 2px 12px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.15)',
      '0 0 20px rgba(200,191,176,0.45), 0 2px 12px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.2)',
    ]
  );
  const knobBg = useTransform(
    x,
    [0, 52],
    [
      'linear-gradient(145deg, #a8a8a8 0%, #787878 50%, #5a5a5a 100%)',
      'linear-gradient(145deg, #e5e4e2 0%, #c8bfb0 50%, #a89e91 100%)',
    ]
  );

  const handleToggle = async () => {
    if (loading) return;

    const next = !isOnline;
    setError(null);

    // Optimistic UI update — animate immediately
    animate(x, next ? 52 : 0, { type: 'spring', ...HEAVY_SPRING });
    onToggle(next);

    // Call the live API
    setLoading(true);
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const res = await fetch('/api/driver/status', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ is_online: next }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to update status');
      }
    } catch (err) {
      console.error('[OnlineOfflineToggle] API error:', err.message);
      setError(err.message);

      // Revert optimistic update on failure
      animate(x, isOnline ? 52 : 0, { type: 'spring', ...HEAVY_SPRING });
      onToggle(isOnline);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="oot-wrapper">
      <motion.div
        className="oot-track"
        style={{ background: trackBg, opacity: loading ? 0.7 : 1 }}
        onTapStart={() => setPressed(true)}
        onTap={() => setPressed(false)}
        onTapCancel={() => setPressed(false)}
        onClick={handleToggle}
        whileTap={{ scale: 0.97 }}
      >
        {/* Track glow for online state */}
        <motion.div
          className="oot-track-glow"
          animate={{ opacity: isOnline ? 1 : 0 }}
          transition={{ duration: 0.4 }}
        />

        {/* Track label */}
        <motion.span
          className="oot-label oot-label--off"
          animate={{ opacity: isOnline ? 0.3 : 0.8 }}
        >
          OFF
        </motion.span>
        <motion.span
          className="oot-label oot-label--on"
          animate={{ opacity: isOnline ? 0.9 : 0.3 }}
        >
          ON
        </motion.span>

        {/* Physical knob */}
        <motion.div
          className="oot-knob"
          style={{ x, background: knobBg, boxShadow: knobShadow }}
          animate={{ scale: pressed ? 0.92 : 1 }}
          transition={{ type: 'spring', ...HEAVY_SPRING }}
        >
          {/* Knob centre pip */}
          <motion.div
            className="oot-knob-pip"
            animate={{
              background: isOnline
                ? 'radial-gradient(circle, #c8bfb0 30%, transparent 70%)'
                : 'radial-gradient(circle, rgba(255,255,255,0.25) 30%, transparent 70%)',
              boxShadow: isOnline
                ? '0 0 8px rgba(200,191,176,0.6)'
                : '0 0 4px rgba(255,255,255,0.1)',
            }}
          />
          {/* Knob grip lines */}
          <div className="oot-knob-grip">
            <span /><span /><span />
          </div>
        </motion.div>
      </motion.div>

      {/* Status text */}
      <motion.p
        className="oot-status"
        animate={{ color: isOnline ? '#c8bfb0' : 'rgba(255,255,255,0.4)' }}
      >
        {loading ? 'Updating…' : isOnline ? 'You are Online' : 'You are Offline'}
      </motion.p>

      {/* Error flash */}
      {error && (
        <motion.p
          className="oot-status"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={{ color: '#ef4444', fontSize: '10px', marginTop: '4px' }}
        >
          {error}
        </motion.p>
      )}
    </div>
  );
}
