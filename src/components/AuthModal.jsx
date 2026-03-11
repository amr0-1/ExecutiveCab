import { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { loginUser } from '../utils/devAuth';

/* ─── Framer presets — heavy, physical, premium ────────────────────────────── */
const SPRING_HEAVY = { type: 'spring', stiffness: 300, damping: 28 };

const BACKDROP_VARIANTS = {
  hidden:  { opacity: 0, pointerEvents: 'none' },
  visible: { opacity: 1, pointerEvents: 'auto', transition: { duration: 0.3 } },
  exit:    { opacity: 0, pointerEvents: 'none', transition: { duration: 0.25 } },
};

const MODAL_VARIANTS = {
  hidden:  { opacity: 0, scale: 0.92, y: 30 },
  visible: { opacity: 1, scale: 1,    y: 0,  transition: SPRING_HEAVY },
  exit:    { opacity: 0, scale: 0.95, y: 20, transition: { duration: 0.2 } },
};

const FORM_VARIANTS = {
  hidden:  { opacity: 0, x: 20 },
  visible: { opacity: 1, x: 0,  transition: { ...SPRING_HEAVY, staggerChildren: 0.06 } },
  exit:    { opacity: 0, x: -20, transition: { duration: 0.15 } },
};

const FIELD_VARIANTS = {
  hidden:  { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: SPRING_HEAVY },
};

/* ─── Styled input field ───────────────────────────────────────────────────── */
/* ─── Styled input field ───────────────────────────────────────────────────── */
function AuthInput({ label, type = 'text', placeholder, value, onChange, icon: Icon }) {
  const [focused, setFocused] = useState(false);
  const [showPw, setShowPw]   = useState(false);

  const isPassword = type === 'password';
  const inputType  = isPassword && showPw ? 'text' : type;

  return (
    <motion.div variants={FIELD_VARIANTS} className="flex flex-col gap-1.5">
      <label className="font-sans text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30">
        {label}
      </label>
      <div className="relative w-full">
        {Icon && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 flex items-center justify-center">
            <Icon className="w-4 h-4" strokeWidth={1.5} />
          </div>
        )}
        <input
          type={inputType}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={`w-full bg-black border border-white/20 rounded-md px-4 py-3 ${
            isPassword ? 'pr-12' : ''
          } text-white placeholder-white/40 focus:border-[#dfd0b8] focus:outline-none font-sans text-sm font-light tracking-wide ${
            Icon ? 'pl-11' : ''
          }`}
          autoComplete={isPassword ? 'current-password' : type === 'email' ? 'email' : 'off'}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPw(!showPw)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 hover:text-[#dfd0b8] flex items-center justify-center transition-colors cursor-pointer"
            aria-label={showPw ? 'Hide password' : 'Show password'}
          >
            {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
    </motion.div>
  );
} 

/* ─── Submit button ────────────────────────────────────────────────────────── */
/* ─── Submit button ────────────────────────────────────────────────────────── */
function AuthSubmitButton({ label, loading }) {
  return (
    <motion.button
      variants={FIELD_VARIANTS}
      type="submit"
      disabled={loading}
      className="font-sans text-xs font-medium tracking-[0.14em] uppercase px-8 py-4 w-full rounded-full border border-[#dfd0b8]/25 text-[#dfd0b8]/70 hover:text-[#dfd0b8] hover:border-[#dfd0b8]/50 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50"
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.97 }}
      transition={SPRING_HEAVY}
    >
      {loading ? 'Processing…' : label}
      {!loading && <ArrowRight className="w-4 h-4" />}
    </motion.button>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════════
   AuthModal — Smoked-glass Login / Register overlay
   ═══════════════════════════════════════════════════════════════════════════ */
/* ─── Role Selector (Register only) ────────────────────────────────────────── */
function RoleSelector({ role, onChange }) {
  const roles = [
    { id: 'user',   label: 'Rider' },
    { id: 'driver', label: 'Driver' },
  ];
  return (
    <motion.div variants={FIELD_VARIANTS} className="flex flex-col gap-1.5">
      <label className="font-sans text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30">
        I want to
      </label>
      <div className="flex gap-2">
        {roles.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => onChange(r.id)}
            className={`flex-1 py-2.5 rounded-md border text-xs font-semibold tracking-[0.12em] uppercase transition-all duration-200 cursor-pointer ${
              role === r.id
                ? 'border-[#dfd0b8]/50 bg-[#dfd0b8]/10 text-[#dfd0b8]'
                : 'border-white/15 bg-black/40 text-white/35 hover:text-white/55'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════════
   AuthModal — Smoked-glass Login / Register overlay
   ═══════════════════════════════════════════════════════════════════════════ */
export default function AuthModal({ onClose, onSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [loading, setLoading] = useState(false);

  // Form state
  const [name, setName]       = useState('');
  const [email, setEmail]     = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [role, setRole]       = useState('user'); // 'user' | 'driver'

  function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    // Simulate async auth — replace with real API call
    setTimeout(() => {
      setLoading(false);
      const selectedRole = mode === 'register' ? role : 'user';
      loginUser({
        name: name || email.split('@')[0],
        email,
        role: selectedRole,
      });
      onSuccess?.(selectedRole);
    }, 1200);
  }

  function switchMode() {
    setMode(mode === 'login' ? 'register' : 'login');
    setName('');
    setEmail('');
    setPassword('');
    setConfirm('');
    setRole('user');
  }

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[9999] flex items-center justify-center px-4"
      variants={BACKDROP_VARIANTS}
      initial="hidden"
      animate="visible"
      exit="exit"
    >
      {/* Backdrop */}
      <motion.div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        exit={{ opacity: 0, pointerEvents: 'none' }}
      />

      {/* ── Modal — Smoked Glass Panel ─────────────────────────────────────── */}
      <motion.div
        className="relative w-full max-w-105 rounded-2xl overflow-hidden"
        style={{
          background: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.10)',
          boxShadow: '0 32px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.04)',
        }}
        variants={MODAL_VARIANTS}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        {/* Close button */}
        <motion.button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-white/50 hover:text-white z-50 cursor-pointer"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          transition={SPRING_HEAVY}
          aria-label="Close authentication modal"
        >
          <X className="w-4 h-4" />
        </motion.button>

        {/* Content */}
        <div className="px-8 pt-10 pb-8">
          {/* Header */}
          <div className="text-center mb-8">
            <motion.span
              className="font-sans text-[10px] font-semibold tracking-[0.35em] uppercase text-champagne/40"
              layout
            >
              {mode === 'login' ? 'Welcome Back' : 'Join Executive'}
            </motion.span>
            <motion.h2
              className="font-sans text-2xl font-bold tracking-tight text-platinum mt-2"
              layout
            >
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </motion.h2>

            {/* Animated underline */}
            <motion.div
              className="mx-auto mt-4 h-px w-12"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(229,228,226,0.3) 50%, transparent)',
              }}
              layout
            />
          </div>

          {/* ── Form with AnimatePresence for smooth Login ↔ Register ──── */}
          <AnimatePresence mode="wait">
            {mode === 'login' ? (
              <motion.form
                key="login-form"
                variants={FORM_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
                onSubmit={handleSubmit}
                className="flex flex-col gap-4"
              >
                <AuthInput
                  label="Email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={setEmail}
                />
                <AuthInput
                  label="Password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={setPassword}
                />

                {/* Forgot password link */}
                <motion.div variants={FIELD_VARIANTS} className="flex justify-end">
                  <button
                    type="button"
                    className="text-[#dfd0b8]/70 hover:text-[#dfd0b8] transition-colors font-medium cursor-pointer font-sans text-[10px] tracking-widest uppercase"
                  >
                    Forgot Password?
                  </button>
                </motion.div>

                <AuthSubmitButton label="Sign In" loading={loading} />
              </motion.form>
            ) : (
              <motion.form
                key="register-form"
                variants={FORM_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
                onSubmit={handleSubmit}
                className="flex flex-col gap-4"
              >
                <AuthInput
                  label="Full Name"
                  type="text"
                  placeholder="John Doe"
                  value={name}
                  onChange={setName}
                />
                <AuthInput
                  label="Email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={setEmail}
                />
                <AuthInput
                  label="Password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={setPassword}
                />
                <AuthInput
                  label="Confirm Password"
                  type="password"
                  placeholder="••••••••"
                  value={confirm}
                  onChange={setConfirm}
                />

                <RoleSelector role={role} onChange={setRole} />

                <AuthSubmitButton label="Create Account" loading={loading} />
              </motion.form>
            )}
          </AnimatePresence>

          {/* ── Divider ───────────────────────────────────────────────────── */}
          <div className="flex items-center gap-4 my-6">
            <div className="flex-1 h-px bg-white/6" />
            <span className="font-sans text-[9px] font-medium tracking-[0.2em] uppercase text-white/15">
              or
            </span>
            <div className="flex-1 h-px bg-white/6" />
          </div>

          {/* ── Toggle mode ───────────────────────────────────────────────── */}
          <div className="text-center">
            <span className="font-sans text-xs font-light text-white/25">
              {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
            </span>{' '}
            <button
              type="button"
              onClick={switchMode}
              className="text-[#c8bfb0] hover:text-[#e8e0d4] transition-colors font-medium cursor-pointer font-sans text-xs tracking-wide"
            >
              {mode === 'login' ? 'Register' : 'Sign In'}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
}
