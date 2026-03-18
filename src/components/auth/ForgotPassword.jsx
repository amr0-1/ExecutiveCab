import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Mail, CheckCircle } from 'lucide-react';
import { ValidatedInput } from '../FormComponents';
import './ForgotPassword.css';

/* ─── Framer presets — matching AuthModal ──────────────────────────────────── */
const SPRING_HEAVY = { type: 'spring', stiffness: 300, damping: 28 };

const FORM_VARIANTS = {
  hidden:  { opacity: 0, x: 20 },
  visible: { opacity: 1, x: 0,  transition: { ...SPRING_HEAVY, staggerChildren: 0.06 } },
  exit:    { opacity: 0, x: -20, transition: { duration: 0.15 } },
};

const FIELD_VARIANTS = {
  hidden:  { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: SPRING_HEAVY },
};

const HEADSHAKE = {
  x: [-4, 4, -4, 4, 0],
  transition: { duration: 0.35, ease: 'easeInOut' },
};

export default function ForgotPassword({ onBack }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('loading');
    setErrorMsg('');
    try {
      const res = await fetch('/api/auth/forgotpassword', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Request failed');
      setStatus('success');
    } catch (err) {
      setErrorMsg(err.message);
      setStatus('error');
    }
  };

  return (
    <motion.div
      key="forgot-form"
      variants={FORM_VARIANTS}
      initial="hidden"
      animate="visible"
      exit="exit"
    >
      {/* Header */}
      <div className="text-center mb-8">
        <motion.span
          variants={FIELD_VARIANTS}
          className="font-sans text-[10px] font-semibold tracking-[0.35em] uppercase text-[#C9A96E]/40"
        >
          Account Recovery
        </motion.span>
        <motion.h2
          variants={FIELD_VARIANTS}
          className="font-['Cormorant_Garamond',serif] text-3xl font-semibold italic tracking-tight text-[#C9A96E] mt-2"
        >
          Reset Password
        </motion.h2>
        <motion.div
          variants={FIELD_VARIANTS}
          className="forgot-password__underline mx-auto mt-4 h-px w-12"
        />
        <motion.p
          variants={FIELD_VARIANTS}
          className="font-sans text-xs font-light text-white/25 mt-4 leading-relaxed"
        >
          Enter the email associated with your account and we&rsquo;ll dispatch a reset link.
        </motion.p>
      </div>

      <AnimatePresence mode="wait">
        {status === 'success' ? (
          /* ── Success state ────────────────────────────────────────────── */
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={SPRING_HEAVY}
            className="flex flex-col items-center gap-4 py-4"
          >
            <div className="w-12 h-12 rounded-full border border-[#C9A96E]/30 bg-[#C9A96E]/[0.07] flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-[#C9A96E]" strokeWidth={1.5} />
            </div>
            <div className="text-center">
              <p className="font-sans text-sm font-semibold tracking-[0.1em] uppercase text-[#C9A96E]/80">
                Link Dispatched
              </p>
              <p className="font-sans text-xs font-light text-white/30 mt-2 leading-relaxed max-w-[280px]">
                If that email is registered, a password reset link has been sent. Check your inbox.
              </p>
            </div>
          </motion.div>
        ) : (
          /* ── Form state ───────────────────────────────────────────────── */
          <motion.form
            key="form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onSubmit={handleSubmit}
            className="flex flex-col gap-5"
            noValidate
          >
            {/* Error banner */}
            <AnimatePresence mode="wait">
              {status === 'error' && errorMsg && (
                <motion.div
                  key="error"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-300"
                >
                  {errorMsg}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Email input */}
            <motion.div
              className="flex flex-col gap-1.5 w-full"
              animate={status === 'error' ? HEADSHAKE : {}}
            >
              {/* <label className="font-sans text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30">
                Email
              </label> */}
              <div className="relative w-full">
                {/* <div className="absolute left-3 top-1/2 -translate-y-1/2 text-white/20 flex items-center justify-center">

                  <Mail className="w-4 h-4" strokeWidth={1.5} />
                </div> */}
                <ValidatedInput
  label="Email"
  type="email"
  placeholder="you@example.com"
  value={email}
  onChange={(e) => setEmail(e.target.value)}
  required
  autoComplete="email"
/>
                {/* <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className={[
                    'w-full rounded-md pl-12 pr-4 py-3.5',
                    'bg-white/[0.05]',
                    'text-[#E8E8E8] placeholder-white/20 text-sm font-light tracking-wide font-sans',
                    'focus:outline-none focus:bg-white/[0.07]',
                    'border border-white/[0.10] focus:border-[#C9A96E]/60 focus:shadow-[0_0_0_1px_rgba(201,169,110,0.08)]',
                    'transition-all duration-200',
                  ].join(' ')}
                  autoComplete="email"
                /> */}
              </div>
            </motion.div>

            {/* Submit button */}
            <motion.button
              type="submit"
              disabled={status === 'loading'}
              className={[
                'w-full rounded-full px-8 py-4',
                'border border-[#C9A96E]/55',
                'bg-[#C9A96E]/12',
                'text-[#C9A96E]',
                'font-sans text-xs font-semibold tracking-[0.2em] uppercase',
                'flex items-center justify-center gap-2',
                'transition-all duration-300',
                'hover:bg-[#C9A96E]/[0.14]',
                'hover:border-[#C9A96E]/60',
                'disabled:opacity-40 disabled:pointer-events-none',
              ].join(' ')}
              whileHover={status === 'loading' ? {} : { y: -1, boxShadow: '0 8px 28px rgba(201,169,110,0.15)' }}
              whileTap={status === 'loading' ? {} : { scale: 0.97 }}
              transition={SPRING_HEAVY}
            >
              {status === 'loading' ? (
                <span className="font-mono text-[10px] tracking-[0.2em] text-[#C9A96E]/50 animate-pulse">
                  [ DISPATCHING... ]
                </span>
              ) : (
                <>
                  Send Reset Link
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </motion.button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* ── Back to Sign In ───────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 my-7">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
        <span className="font-sans text-[9px] font-medium tracking-[0.25em] uppercase text-white/20">
          or
        </span>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
      </div>

      <div className="text-center">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[#C9A96E]/70 hover:text-[#C9A96E] transition-colors font-medium cursor-pointer font-sans text-xs tracking-wide"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Sign In
        </button>
      </div>
    </motion.div>
  );
}
