import { motion, AnimatePresence } from 'framer-motion';
import { X, Copy, MessageCircle, Clock } from 'lucide-react';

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

/* ─── Share option button ──────────────────────────────────────────────────── */
function ShareOption({ icon: Icon, label, onClick }) {
  return (
    <motion.button
      variants={ITEM_VARIANTS}
      onClick={onClick}
      className="flex items-center gap-4 w-full px-5 py-4 rounded-xl bg-white/4 border border-white/8 hover:bg-white/8 hover:border-white/15 transition-all duration-300 cursor-pointer"
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.98 }}
      transition={SPRING_HEAVY}
    >
      <div className="w-10 h-10 rounded-full bg-white/6 border border-white/10 flex items-center justify-center flex-shrink-0">
        <Icon className="w-4 h-4 text-white/50" strokeWidth={1.5} />
      </div>
      <span className="font-sans text-sm font-medium text-white/70 tracking-wide">
        {label}
      </span>
    </motion.button>
  );
}

/* ─── Share ETA Sheet ──────────────────────────────────────────────────────── */
export default function ShareETASheet({ etaMinutes, driverName, onClose, onShare }) {
  function handleCopyETA() {
    const etaText = `My Executive Ride arrives in ~${etaMinutes} min. Driver: ${driverName}.`;
    navigator.clipboard.writeText(etaText).then(() => {
      onShare?.('copied');
    });
  }

  function handleShareWhatsApp() {
    const etaText = `My Executive Ride arrives in ~${etaMinutes} min. Driver: ${driverName}.`;
    navigator.clipboard.writeText(etaText).then(() => {
      onShare?.('whatsapp');
    });
  }

  function handleShareSMS() {
    const etaText = `My Executive Ride arrives in ~${etaMinutes} min. Driver: ${driverName}.`;
    navigator.clipboard.writeText(etaText).then(() => {
      onShare?.('sms');
    });
  }

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[200] flex items-end justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {/* Backdrop */}
        <motion.div
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Share sheet */}
        <motion.div
          className="relative w-full max-w-[420px] rounded-t-2xl overflow-hidden"
          style={{
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            borderBottom: 'none',
            boxShadow: '0 -12px 40px rgba(0,0,0,0.6)',
          }}
          variants={PANEL_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
        >
          {/* ── Header ───────────────────────────────────────────────────── */}
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <div>
              <span className="font-sans text-[10px] font-semibold tracking-[0.25em] uppercase text-white/30">
                Share Your
              </span>
              <h3 className="font-sans text-lg font-bold text-white/85 mt-0.5">
                Arrival ETA
              </h3>
            </div>
            <motion.button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-white/50 hover:text-white transition-colors cursor-pointer"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              transition={SPRING_HEAVY}
              aria-label="Close share sheet"
            >
              <X className="w-4 h-4" />
            </motion.button>
          </div>

          {/* ── ETA display — Monospace as per spec ──────────────────────── */}
          <div className="mx-5 mb-5 px-5 py-4 rounded-xl bg-white/3 border border-white/8 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#E5E4E2]/15 to-[#F7E7CE]/15 border border-white/10 flex items-center justify-center flex-shrink-0">
              <Clock className="w-4 h-4 text-[#F7E7CE]/70" strokeWidth={1.5} />
            </div>
            <div className="flex flex-col">
              <span className="font-sans text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30">
                Estimated Arrival
              </span>
              <span className="font-mono text-2xl font-bold text-white/90 tracking-tight tabular-nums">
                {etaMinutes} <span className="text-base text-white/40">min</span>
              </span>
            </div>
          </div>

          {/* ── Share options ─────────────────────────────────────────────── */}
          <motion.div
            className="flex flex-col gap-3 px-5 pb-10"
            initial="hidden"
            animate="visible"
            variants={{
              visible: { transition: { staggerChildren: 0.08 } },
            }}
          >
            <ShareOption
              icon={Copy}
              label="Copy ETA to Clipboard"
              onClick={handleCopyETA}
            />
            <ShareOption
              icon={MessageCircle}
              label="Share via WhatsApp"
              onClick={handleShareWhatsApp}
            />
            <ShareOption
              icon={MessageCircle}
              label="Share via SMS"
              onClick={handleShareSMS}
            />
          </motion.div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
