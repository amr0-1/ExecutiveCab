import { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginUser } from '../../utils/devAuth';
import { loginSchema, registerSchema, forgotPasswordSchema } from '../../utils/validationSchemas';
import { ValidatedInput, SubmitButton, FieldError } from '../FormComponents';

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
/* (retained for the RoleSelector; main inputs now use ValidatedInput) */

/* ─── Submit button — now using SubmitButton from FormComponents ───────── */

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
                ? 'border-[#C9A96E]/50 bg-[#C9A96E]/10 text-[#C9A96E]'
                : 'border-white/10 bg-white/[0.03] text-white/30 hover:text-white/50'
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
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [resetSent, setResetSent] = useState(false);

  const schema = mode === 'login' ? loginSchema 
    : mode === 'register' ? registerSchema 
    : forgotPasswordSchema;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setValue,
    watch,
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirm: '',
      role: 'user',
    },
  });

  const currentRole = watch('role');

  const [serverError, setServerError] = useState('');

  async function onValid(data) {
    setServerError('');
    
    if (mode === 'forgot') {
      try {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: data.email }),
        });

        if (!res.ok) {
          const json = await res.json().catch(() => ({}));
          setServerError(json.message || 'Failed to send reset link');
          return;
        }

        setResetSent(true);
      } catch {
        setServerError('Network error — could not reach server');
      }
      return;
    }

    const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';

    const body = mode === 'login'
      ? { email: data.email, password: data.password }
      : {
          name: data.name,
          email: data.email,
          password: data.password,
          role: data.role === 'user' ? 'passenger' : data.role,
        };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json();

      if (!res.ok) {
        setServerError(json.message || 'Authentication failed');
        return;
      }

      localStorage.setItem('executive_token', json.token);

      const frontendRole = json.user.role === 'passenger' ? 'user' : json.user.role;
      loginUser({
        name: json.user.name,
        email: json.user.email,
        role: frontendRole,
      });
      onSuccess?.(frontendRole);
    } catch {
      setServerError('Network error — could not reach server');
    }
  }

  function handleModeChange(newMode) {
    setMode(newMode);
    setResetSent(false);
    setServerError('');
    reset({ name: '', email: '', password: '', confirm: '', role: 'user' });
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
        className="relative w-full rounded-2xl overflow-hidden"
        style={{
          maxWidth: '420px',
          width: '100%',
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
          className="absolute top-4 right-4 p-2 text-white/30 hover:text-white/80 transition-colors z-50 cursor-pointer"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          transition={SPRING_HEAVY}
          aria-label="Close authentication modal"
        >
          <X className="w-4 h-4" />
        </motion.button>

        {/* Content */}
        <div className="px-6 pt-12 pb-8">
          {/* Header */}
          <div className="text-center mb-8">
            <motion.span
              className="font-sans text-[10px] font-semibold tracking-[0.35em] uppercase text-[#C9A96E]/40"
              layout
            >
              {mode === 'login' ? 'Welcome Back' : mode === 'register' ? 'Join Executive' : 'Account Recovery'}
            </motion.span>
            <motion.h2
              className="font-['Cormorant_Garamond',serif] text-3xl font-semibold italic tracking-tight text-[#E8E8E8] mt-2"
              layout
            >
              {mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Reset Password'}
            </motion.h2>

            {/* Animated underline */}
            <motion.div
              className="mx-auto mt-4 h-px w-12"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(201,169,110,0.25) 50%, transparent)',
              }}
              layout
            />
          </div>

          {/* Server error banner */}
          {serverError && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-300"
            >
              {serverError}
            </motion.div>
          )}

          {/* ── Form with AnimatePresence for smooth Login ↔ Register ──── */}
          <AnimatePresence mode="wait">
            {mode === 'login' ? (
              <motion.form
                key="login-form"
                variants={FORM_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
                onSubmit={handleSubmit(onValid)}
                className="flex flex-col gap-5"
                noValidate
              >
                <ValidatedInput
                  label="Email"
                  type="email"
                  placeholder="you@example.com"
                  error={errors.email?.message}
                  {...register('email')}
                />
                <ValidatedInput
                  label="Password"
                  type="password"
                  placeholder="••••••••"
                  error={errors.password?.message}
                  {...register('password')}
                />

                {/* Forgot password link */}
                <motion.div variants={FIELD_VARIANTS} className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleModeChange('forgot')}
                    className="text-[#C9A96E]/50 hover:text-[#C9A96E]/80 transition-colors font-medium cursor-pointer font-sans text-[10px] tracking-widest uppercase"
                  >
                    Forgot Password?
                  </button>
                </motion.div>

                <SubmitButton
                  label="Sign In"
                  loading={isSubmitting}
                  loadingText="[ AUTHENTICATING... ]"
                />
              </motion.form>
            ) : mode === 'forgot' ? (
              <motion.form
                key="forgot-form"
                variants={FORM_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
                onSubmit={handleSubmit(onValid)}
                className="flex flex-col gap-5"
                noValidate
              >
                {resetSent ? (
                  <motion.div variants={FIELD_VARIANTS} className="text-center py-4">
                    <div className="w-12 h-12 rounded-full border border-[#C9A96E]/30 bg-[#C9A96E]/10 flex items-center justify-center mx-auto mb-4">
                      <span className="text-[#C9A96E] text-xl">✓</span>
                    </div>
                    <h3 className="text-white text-lg mb-2 font-['Cormorant_Garamond',serif] italic tracking-tight">Reset Link Sent</h3>
                    <p className="text-white/50 text-xs leading-relaxed mb-6 px-4">
                      We've sent password reset instructions to your email address.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleModeChange('login')}
                      className="w-full py-3 rounded-md bg-white/5 text-white/50 hover:bg-white/10 hover:text-white transition-all duration-200 text-xs font-semibold tracking-widest uppercase cursor-pointer"
                    >
                      Return to Sign In
                    </button>
                  </motion.div>
                ) : (
                  <>
                    <motion.div variants={FIELD_VARIANTS} className="mb-2">
                       <p className="text-white/50 text-xs leading-relaxed text-center">
                         Enter your email address and we'll send you a link to reset your password.
                       </p>
                    </motion.div>
                    <ValidatedInput
                      label="Email"
                      type="email"
                      placeholder="you@example.com"
                      error={errors.email?.message}
                      {...register('email')}
                    />
                    <SubmitButton
                      label="Send Reset Link"
                      loading={isSubmitting}
                      loadingText="[ SENDING... ]"
                    />
                  </>
                )}
              </motion.form>
            ) : (
              <motion.form
                key="register-form"
                variants={FORM_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
                onSubmit={handleSubmit(onValid)}
                className="flex flex-col gap-5"
                noValidate
              >
                <ValidatedInput
                  label="Full Name"
                  type="text"
                  placeholder="John Doe"
                  error={errors.name?.message}
                  {...register('name')}
                />
                <ValidatedInput
                  label="Email"
                  type="email"
                  placeholder="you@example.com"
                  error={errors.email?.message}
                  {...register('email')}
                />
                <ValidatedInput
                  label="Password"
                  type="password"
                  placeholder="••••••••"
                  error={errors.password?.message}
                  {...register('password')}
                />
                <ValidatedInput
                  label="Confirm Password"
                  type="password"
                  placeholder="••••••••"
                  error={errors.confirm?.message}
                  {...register('confirm')}
                />

                <RoleSelector role={currentRole} onChange={(r) => setValue('role', r)} />
                <FieldError message={errors.role?.message} />

                <SubmitButton
                  label="Create Account"
                  loading={isSubmitting}
                  loadingText="[ REGISTERING... ]"
                />
              </motion.form>
            )}
          </AnimatePresence>

          {/* ── Divider ───────────────────────────────────────────────────── */}
          <div className="flex items-center gap-3 my-7">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
            <span className="font-sans text-[9px] font-medium tracking-[0.25em] uppercase text-white/20">
              or
            </span>
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
          </div>

          {/* ── Toggle mode ───────────────────────────────────────────────── */}
          <div className="text-center">
            <span className="font-sans text-xs font-light text-white/25">
              {mode === 'login' ? "Don't have an account?" : mode === 'register' ? 'Already have an account?' : 'Remember your password?'}
            </span>{' '}
            <button
              type="button"
              onClick={() => handleModeChange(mode === 'login' ? 'register' : 'login')}
              className="text-[#C9A96E]/70 hover:text-[#C9A96E] transition-colors font-medium cursor-pointer font-sans text-xs tracking-wide"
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
