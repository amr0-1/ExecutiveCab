import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Lock, CheckCircle, Eye, EyeOff } from 'lucide-react';

/* ─── Framer presets — matching AuthModal / ForgotPassword ─────────────────── */
const SPRING_HEAVY = { type: 'spring', stiffness: 300, damping: 28 };

const FORM_VARIANTS = {
  hidden:  { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { ...SPRING_HEAVY, staggerChildren: 0.08 } },
  exit:    { opacity: 0, y: -20, transition: { duration: 0.15 } },
};

const FIELD_VARIANTS = {
  hidden:  { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: SPRING_HEAVY },
};

const HEADSHAKE = {
  x: [-4, 4, -4, 4, 0],
  transition: { duration: 0.35, ease: 'easeInOut' },
};

/* ─── Password input with toggle ───────────────────────────────────────────── */
function PasswordField({ label, value, onChange, placeholder = '••••••••' }) {
  const [show, setShow] = useState(false);
  return (
    <motion.div variants={FIELD_VARIANTS} className="flex flex-col gap-1.5 w-full">
      <label className="font-sans text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30">
        {label}
      </label>
      <div className="relative w-full">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 flex items-center justify-center">
          <Lock className="w-4 h-4" strokeWidth={1.5} />
        </div>
        <input
          type={show ? 'text' : 'password'}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          required
          minLength={8}
          className={[
            'w-full rounded-md pl-11 pr-12 py-3.5',
            'bg-white/[0.05]',
            "text-[#E8E8E8] placeholder-white/20 text-sm font-light tracking-wide font-['JetBrains_Mono',monospace]",
            'focus:outline-none focus:bg-white/[0.07]',
            'border border-white/[0.10] focus:border-[#C9A96E]/60 focus:shadow-[0_0_0_1px_rgba(201,169,110,0.08)]',
            'transition-all duration-200',
          ].join(' ')}
          autoComplete="new-password"
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-[#C9A96E] flex items-center justify-center transition-colors cursor-pointer"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════════
   ResetPassword — Standalone page reached via emailed reset link
   ═══════════════════════════════════════════════════════════════════════════ */
export default function ResetPassword() {
  const { resettoken } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      setErrorMsg('Passwords do not match.');
      setStatus('error');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters.');
      setStatus('error');
      return;
    }
    setStatus('loading');
    setErrorMsg('');
    try {
      const res = await fetch(`/api/auth/resetpassword/${resettoken}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Reset failed.');
      setStatus('success');
      setTimeout(() => navigate('/'), 2500);
    } catch (err) {
      setErrorMsg(err.message);
      setStatus('error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center px-4"
      style={{
        background: 'radial-gradient(ellipse at 50% 40%, #1a1a1a 0%, #0a0a0a 100%)',
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={SPRING_HEAVY}
        className="w-full rounded-2xl overflow-hidden"
        style={{
          maxWidth: '420px',
          background: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.10)',
          boxShadow: '0 32px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.04)',
        }}
      >
        <div className="px-6 pt-12 pb-8">
          {/* Header */}
          <div className="text-center mb-8">
            <motion.span
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, ...SPRING_HEAVY }}
              className="font-sans text-[10px] font-semibold tracking-[0.35em] uppercase text-[#C9A96E]/40"
            >
              Account Recovery
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, ...SPRING_HEAVY }}
              className="font-['Cormorant_Garamond',serif] text-3xl font-semibold italic tracking-tight text-[#E8E8E8] mt-2"
            >
              New Password
            </motion.h2>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="mx-auto mt-4 h-px w-12"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(201,169,110,0.25) 50%, transparent)',
              }}
            />
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, ...SPRING_HEAVY }}
              className="font-sans text-xs font-light text-white/25 mt-4 leading-relaxed"
            >
              Choose a new password for your account.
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
                    Password Updated
                  </p>
                  <p className="font-sans text-xs font-light text-white/30 mt-2 leading-relaxed max-w-[280px]">
                    Redirecting you to sign in&hellip;
                  </p>
                </div>
              </motion.div>
            ) : (
              /* ── Form state ───────────────────────────────────────────────── */
              <motion.form
                key="form"
                variants={FORM_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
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

                {/* Password fields */}
                <motion.div
                  animate={status === 'error' ? HEADSHAKE : {}}
                  className="flex flex-col gap-5"
                >
                  <PasswordField
                    label="New Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 characters"
                  />
                  <PasswordField
                    label="Confirm Password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </motion.div>

                {/* Submit button */}
                <motion.button
                  variants={FIELD_VARIANTS}
                  type="submit"
                  disabled={status === 'loading'}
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
                  ].join(' ')}
                  whileHover={status === 'loading' ? {} : { y: -1, boxShadow: '0 8px 28px rgba(201,169,110,0.15)' }}
                  whileTap={status === 'loading' ? {} : { scale: 0.97 }}
                  transition={SPRING_HEAVY}
                >
                  {status === 'loading' ? (
                    <span className="font-mono text-[10px] tracking-[0.2em] text-[#C9A96E]/50 animate-pulse">
                      [ RESETTING... ]
                    </span>
                  ) : (
                    <>
                      Reset Password
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
