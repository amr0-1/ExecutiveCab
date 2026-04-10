import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Copy, MessageCircle, Clock, Link2, CheckCircle } from 'lucide-react';

/* ─── Framer presets ───────────────────────────────────────────────────────── */
const SPRING_HEAVY = { type: 'spring', stiffness: 300, damping: 28 };

const PANEL_VARIANTS = {
  hidden:  { y: '100%', opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { type: 'spring', damping: 25, stiffness: 120, mass: 1.2 } },
  exit:    { y: '100%', opacity: 0, transition: { duration: 0.3, ease: 'easeIn' } },
};

const ITEM_VARIANTS = {
  hidden:  { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: SPRING_HEAVY },
};

const TOKEN_KEY = 'executive_token';

function authHeaders() {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

/* ─── Share option button ──────────────────────────────────────────────────── */
function ShareOption({ icon: Icon, label, onClick, copied }) {
  return (
    <motion.button
      variants={ITEM_VARIANTS}
      onClick={onClick}
      className="flex items-center gap-4 w-full px-5 py-4 rounded-xl bg-white/4 border border-white/8 hover:bg-white/8 hover:border-white/15 transition-all duration-300 cursor-pointer"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        width: '100%',
        padding: '16px 20px',
        borderRadius: '12px',
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
        cursor: 'pointer',
        transition: 'all 0.3s',
      }}
      whileHover={{ scale: 1.01, background: 'rgba(255,255,255,0.08)' }}
      whileTap={{ scale: 0.98 }}
      transition={SPRING_HEAVY}
    >
      <div style={{
        width: '40px',
        height: '40px',
        borderRadius: '50%',
        background: 'rgba(255,255,255,0.06)',
        border: '1px solid rgba(255,255,255,0.1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}>
        {copied ? (
          <CheckCircle style={{ width: '16px', height: '16px', color: 'rgba(100,200,100,0.7)' }} strokeWidth={1.5} />
        ) : (
          <Icon style={{ width: '16px', height: '16px', color: 'rgba(255,255,255,0.5)' }} strokeWidth={1.5} />
        )}
      </div>
      <span style={{
        fontFamily: "'Inter', sans-serif",
        fontSize: '13px',
        fontWeight: 500,
        color: copied ? 'rgba(100,200,100,0.8)' : 'rgba(255,255,255,0.7)',
        letterSpacing: '0.02em',
      }}>
        {copied ? 'Copied!' : label}
      </span>
    </motion.button>
  );
}

/* ─── Share ETA Sheet ──────────────────────────────────────────────────────── */
export default function ShareETASheet({ etaMinutes, driverName, rideId, onClose, onShare }) {
  const [trackingUrl, setTrackingUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(null); // 'link' | 'whatsapp' | 'sms'

  // ── Generate tracking link from API ─────────────────────────────────────
  const getTrackingUrl = useCallback(async () => {
    if (trackingUrl) return trackingUrl;
    if (!rideId) return null;

    setLoading(true);
    try {
      const res = await fetch(`/api/rides/${rideId}/share`, {
        method: 'POST',
        headers: authHeaders(),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        const url = `${window.location.origin}/track/${json.tracking_token}`;
        setTrackingUrl(url);
        return url;
      }
    } catch (err) {
      console.error('[ShareETASheet] Failed to generate tracking link:', err.message);
    } finally {
      setLoading(false);
    }
    return null;
  }, [rideId, trackingUrl]);

  // ── Share handlers ──────────────────────────────────────────────────────
  const handleCopyLink = useCallback(async () => {
    const url = await getTrackingUrl();
    const text = url
      ? `Track my Executive Ride live: ${url}`
      : `My Executive Ride arrives in ~${etaMinutes} min. Driver: ${driverName}.`;
    navigator.clipboard.writeText(text).then(() => {
      setCopied('link');
      setTimeout(() => setCopied(null), 2000);
      onShare?.('copied');
    });
  }, [getTrackingUrl, etaMinutes, driverName, onShare]);

  const handleShareWhatsApp = useCallback(async () => {
    const url = await getTrackingUrl();
    const text = url
      ? `Track my Executive Ride live: ${url}`
      : `My Executive Ride arrives in ~${etaMinutes} min. Driver: ${driverName}.`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank');
    onShare?.('whatsapp');
  }, [getTrackingUrl, etaMinutes, driverName, onShare]);

  const handleShareSMS = useCallback(async () => {
    const url = await getTrackingUrl();
    const text = url
      ? `Track my Executive Ride live: ${url}`
      : `My Executive Ride arrives in ~${etaMinutes} min. Driver: ${driverName}.`;
    navigator.clipboard.writeText(text).then(() => {
      setCopied('sms');
      setTimeout(() => setCopied(null), 2000);
      onShare?.('sms');
    });
  }, [getTrackingUrl, etaMinutes, driverName, onShare]);

  return (
    <AnimatePresence>
      <motion.div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 200,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {/* Backdrop */}
        <motion.div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          }}
          onClick={onClose}
        />

        {/* Share sheet */}
        <motion.div
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: '420px',
            borderRadius: '16px 16px 0 0',
            overflow: 'hidden',
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            border: '1px solid rgba(255,255,255,0.15)',
            borderBottom: 'none',
            boxShadow: '0 -12px 40px rgba(0,0,0,0.6)',
          }}
          variants={PANEL_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
        >
          {/* ── Header ───────────────────────────────────────────────────── */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '20px 20px 12px',
          }}>
            <div>
              <span style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: '10px',
                fontWeight: 600,
                letterSpacing: '0.25em',
                textTransform: 'uppercase',
                color: 'rgba(255,255,255,0.3)',
              }}>
                Share Your
              </span>
              <h3 style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: '18px',
                fontWeight: 700,
                color: 'rgba(255,255,255,0.85)',
                marginTop: '2px',
              }}>
                Arrival ETA
              </h3>
            </div>
            <motion.button
              onClick={onClose}
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'rgba(255,255,255,0.5)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              transition={SPRING_HEAVY}
              aria-label="Close share sheet"
            >
              <X style={{ width: '16px', height: '16px' }} />
            </motion.button>
          </div>

          {/* ── ETA display ──────────────────────────────────────────────── */}
          <div style={{
            margin: '0 20px 20px',
            padding: '16px 20px',
            borderRadius: '12px',
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
          }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(229,228,226,0.15), rgba(247,231,206,0.15))',
              border: '1px solid rgba(255,255,255,0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>
              <Clock style={{ width: '16px', height: '16px', color: 'rgba(247,231,206,0.7)' }} strokeWidth={1.5} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: '10px',
                fontWeight: 600,
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                color: 'rgba(255,255,255,0.3)',
              }}>
                Estimated Arrival
              </span>
              <span style={{
                fontFamily: "'JetBrains Mono', 'SF Mono', monospace",
                fontSize: '24px',
                fontWeight: 700,
                color: 'rgba(255,255,255,0.9)',
                letterSpacing: '-0.02em',
              }}>
                {etaMinutes} <span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.4)' }}>min</span>
              </span>
            </div>
          </div>

          {/* ── Tracking link preview ────────────────────────────────────── */}
          {trackingUrl && (
            <div style={{
              margin: '0 20px 16px',
              padding: '10px 16px',
              borderRadius: '8px',
              background: 'rgba(200,191,176,0.06)',
              border: '1px solid rgba(200,191,176,0.12)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              <Link2 style={{ width: '12px', height: '12px', color: 'rgba(200,191,176,0.5)', flexShrink: 0 }} />
              <span style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '10px',
                color: 'rgba(200,191,176,0.6)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                {trackingUrl}
              </span>
            </div>
          )}

          {/* ── Share options ─────────────────────────────────────────────── */}
          <motion.div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              padding: '0 20px 40px',
            }}
            initial="hidden"
            animate="visible"
            variants={{
              visible: { transition: { staggerChildren: 0.08 } },
            }}
          >
            <ShareOption
              icon={Copy}
              label={loading ? 'Generating link…' : 'Copy Tracking Link'}
              onClick={handleCopyLink}
              copied={copied === 'link'}
            />
            <ShareOption
              icon={MessageCircle}
              label="Share via WhatsApp"
              onClick={handleShareWhatsApp}
              copied={copied === 'whatsapp'}
            />
            <ShareOption
              icon={MessageCircle}
              label="Share via SMS"
              onClick={handleShareSMS}
              copied={copied === 'sms'}
            />
          </motion.div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
