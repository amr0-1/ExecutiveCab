// ═══════════════════════════════════════════════════════════════════════════
//  FormComponents.jsx — "Machined Metal" validated form primitives
//
//  Reusable across the entire app. Integrates with react-hook-form.
//  • <FieldError />    — Monospace crimson error text with AnimatePresence
//  • <ValidatedInput /> — Input with headshake + border-shift on error
//  • <SubmitButton />  — Champagne gradient with loading sequence
// ═══════════════════════════════════════════════════════════════════════════
import { useState, forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';

/* ═══ Framer presets ════════════════════════════════════════════════════════ */
const SPRING_HEAVY = { type: 'spring', stiffness: 300, damping: 28 };

const HEADSHAKE = {
  x: [-4, 4, -4, 4, 0],
  transition: { duration: 0.35, ease: 'easeInOut' },
};

/* ═══ FieldError ═══════════════════════════════════════════════════════════ */
export function FieldError({ message }) {
  return (
    <AnimatePresence mode="wait">
      {message && (
        <motion.p
          key={message}
          initial={{ opacity: 0, y: -4, height: 0 }}
          animate={{ opacity: 1, y: 0, height: 'auto' }}
          exit={{ opacity: 0, y: -4, height: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="font-mono text-xs tracking-wider text-[#8B0000] mt-1 overflow-hidden"
        >
          {message}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

/* ═══ ValidatedInput ══════════════════════════════════════════════════════ */
export const ValidatedInput = forwardRef(function ValidatedInput(
  {
    label,
    type = 'text',
    placeholder,
    error,
    icon: Icon,
    mono,
    className: extraClass = '',
    ...rest
  },
  ref,
) {
  const [showPw, setShowPw] = useState(false);
  const isPassword = type === 'password';
  const inputType  = isPassword && showPw ? 'text' : type;
  const hasError   = !!error;

  return (
    <motion.div
      className="flex flex-col gap-1.5 w-full"
      animate={hasError ? HEADSHAKE : {}}
    >
      {label && (
        <label className="font-sans text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30">
          {label}
        </label>
      )}
      <div className="relative w-full">
        {Icon && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 flex items-center justify-center">
            <Icon className="w-4 h-4" strokeWidth={1.5} />
          </div>
        )}
        <input
          ref={ref}
          type={inputType}
          placeholder={placeholder}
          className={[
            // ── Layout ──────────────────────────────────────────────────
            'w-full rounded-md px-4 py-3.5',
            // ── Visual — subtle surface so field reads against modal bg ─
            'bg-white/[0.05]',
            // ── Typography ──────────────────────────────────────────────
            'text-[#E8E8E8] placeholder-white/20 text-sm font-light tracking-wide',
            // ── Focus ───────────────────────────────────────────────────
            'focus:outline-none focus:bg-white/[0.07]',
            // ── Icon / password padding ──────────────────────────────────
            Icon ? 'pl-11' : '',
            isPassword ? 'pr-12' : '',
            // ── Mono override ───────────────────────────────────────────
            mono ? "font-['JetBrains_Mono',monospace] tracking-[0.14em]" : 'font-sans',
            // ── Border — error vs normal vs focus ───────────────────────
            hasError
              ? 'border border-[#8B0000]/50 shadow-[inset_0_0_6px_rgba(139,0,0,0.15)]'
              : 'border border-white/[0.10] focus:border-[#C9A96E]/60 focus:shadow-[0_0_0_1px_rgba(201,169,110,0.08)]',
            'transition-all duration-200',
            extraClass,
          ].join(' ')}
          autoComplete={isPassword ? 'current-password' : type === 'email' ? 'email' : 'off'}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPw((v) => !v)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-[#C9A96E] flex items-center justify-center transition-colors cursor-pointer"
            aria-label={showPw ? 'Hide password' : 'Show password'}
          >
            {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      <FieldError message={error} />
    </motion.div>
  );
});

/* ═══ SubmitButton — Champagne CTA ═══════════════════════════════════════ */
export function SubmitButton({ label, loading, loadingText = '[ PROCESSING... ]', icon, className = '' }) {
  return (
    <motion.button
      type="submit"
      disabled={loading}
      className={[
        'w-full rounded-full px-8 py-4',
        'border border-[#C9A96E]/35',
        'bg-[#C9A96E]/[0.07]',
        'text-[#C9A96E]',
        'font-sans text-xs font-semibold tracking-[0.2em] uppercase',
        'flex items-center justify-center gap-2',
        'transition-all duration-300',
        'hover:bg-[#C9A96E]/[0.14]',
        'hover:border-[#C9A96E]/60',
        'disabled:opacity-40 disabled:pointer-events-none',
        className,
      ].join(' ')}
      whileHover={loading ? {} : { y: -1, boxShadow: '0 8px 28px rgba(201,169,110,0.15)' }}
      whileTap={loading ? {} : { scale: 0.97 }}
      transition={SPRING_HEAVY}
    >
      {loading ? (
        <span className="font-mono text-[10px] tracking-[0.2em] text-[#C9A96E]/50 animate-pulse">
          {loadingText}
        </span>
      ) : (
        <>
          {label}
          {icon || <ArrowRight className="w-3.5 h-3.5" />}
        </>
      )}
    </motion.button>
  );
}