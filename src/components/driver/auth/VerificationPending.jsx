import { motion } from 'framer-motion';
import { Clock, Shield } from 'lucide-react';

const SPRING = { type: 'spring', stiffness: 380, damping: 28 };

export default function VerificationPending({ onDone }) {
  return (
    <div className="flex flex-col items-center text-center py-4">
      {/* Animated shield icon */}
      <motion.div
        className="w-16 h-16 rounded-full flex items-center justify-center mb-5"
        style={{
          background: 'linear-gradient(145deg, rgba(247,231,206,0.08), rgba(229,228,226,0.04))',
          border: '1px solid rgba(247, 231, 206, 0.15)',
        }}
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ ...SPRING, delay: 0.15 }}
      >
        <Shield className="w-7 h-7 text-champagne/60" strokeWidth={1.3} />
      </motion.div>

      <motion.h3
        className="font-sans text-base font-bold tracking-tight text-platinum mb-2"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING, delay: 0.25 }}
      >
        Verification In Progress
      </motion.h3>

      <motion.p
        className="font-sans text-xs font-light text-white/35 leading-relaxed max-w-70 mb-6"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING, delay: 0.35 }}
      >
        Our team is reviewing your documents. You&rsquo;ll receive a notification
        once your account is approved — typically within 24&ndash;48 hours.
      </motion.p>

      {/* ETA pill */}
      <motion.div
        className="flex items-center gap-2 px-4 py-2 rounded-full mb-6"
        style={{
          background: 'rgba(247, 231, 206, 0.05)',
          border: '1px solid rgba(247, 231, 206, 0.12)',
        }}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ ...SPRING, delay: 0.45 }}
      >
        <Clock className="w-3.5 h-3.5 text-champagne/50" strokeWidth={1.5} />
        <span className="font-['JetBrains_Mono',monospace] text-[10px] tracking-widest text-champagne/55">
          EST. 24–48 HRS
        </span>
      </motion.div>

      {/* Done button */}
      <motion.button
        type="button"
        onClick={() => onDone?.()}
        className="font-sans text-[10px] font-medium tracking-[0.14em] uppercase px-8 py-3 rounded-full border border-[#dfd0b8]/25 text-[#dfd0b8]/70 hover:text-[#dfd0b8] hover:border-[#dfd0b8]/50 transition-all cursor-pointer"
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.97 }}
        transition={SPRING}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        Got it
      </motion.button>
    </div>
  );
}
