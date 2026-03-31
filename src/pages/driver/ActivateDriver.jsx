import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { resetPasswordSchema } from '../../utils/validationSchemas';
import { ValidatedInput, SubmitButton } from '../../components/FormComponents';
import { loginUser, normalizeRole } from '../../utils/devAuth';

const SPRING_HEAVY = { type: 'spring', stiffness: 300, damping: 28 };

const CONTAINER_VARIANTS = {
  hidden: { opacity: 0, scale: 0.95, y: 30 },
  visible: { opacity: 1, scale: 1, y: 0, transition: SPRING_HEAVY },
  exit: { opacity: 0, scale: 0.95, y: 20, transition: { duration: 0.2 } },
};

const FORM_VARIANTS = {
  hidden: { opacity: 0, x: 20 },
  visible: { opacity: 1, x: 0, transition: { ...SPRING_HEAVY, staggerChildren: 0.06 } },
};

export default function ActivateDriver() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState(false);

  // We reuse resetPasswordSchema since it validates password & confirm fields perfectly
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: '',
      confirm: '',
    },
  });

  async function onValid(data) {
    setServerError('');
    try {
      const res = await fetch(`/api/auth/driver-activate/${token}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password: data.password }),
      });

      const json = await res.json();

      if (!res.ok) {
        setServerError(json.message || 'Failed to activate account');
        return;
      }

      // Success: Save token & log in via devAuth mock
      if (json.token) {
        localStorage.setItem('executive_token', json.token);
      }

      if (json.user) {
        const frontendRole = normalizeRole(json?.user?.role, json?.user);
        loginUser({
          name: json.user.name,
          email: json.user.email,
          role: frontendRole,
          driver_profile: json?.user?.driver_profile,
        });
      }

      setSuccess(true);
    } catch (err) {
      setServerError('Network error — could not reach server. Ensure backend is running.');
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#050505] relative overflow-hidden">
      {/* Background radial gradient simulating a spotlight */}
      <div 
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at 50% 0%, rgba(200, 191, 176, 0.08) 0%, transparent 60%)'
        }}
      />
      
      <motion.div
        className="relative z-10 w-full rounded-2xl overflow-hidden"
        style={{
          maxWidth: '420px',
          background: 'rgba(12, 12, 12, 0.7)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.10)',
          boxShadow: '0 32px 80px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.03)',
        }}
        variants={CONTAINER_VARIANTS}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        <div className="px-6 py-10">
          <div className="text-center mb-8">
            <motion.span
              className="font-sans text-[10px] font-semibold tracking-[0.35em] uppercase text-[#C9A96E]/40"
              layout
            >
              FLEET ONBOARDING
            </motion.span>
            <motion.h2
              className="font-['Cormorant_Garamond',serif] text-3xl font-semibold italic tracking-tight text-[#E8E8E8] mt-2"
              layout
            >
              Activate Account
            </motion.h2>

            <motion.div
              className="mx-auto mt-4 h-px w-12"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(201,169,110,0.25) 50%, transparent)',
              }}
              layout
            />
          </div>

          {serverError && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-300"
            >
              {serverError}
            </motion.div>
          )}

          {success ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-4"
            >
              <div className="w-16 h-16 rounded-full border border-[#C9A96E]/30 bg-[#C9A96E]/10 flex items-center justify-center mx-auto mb-6">
                <span className="text-[#C9A96E] text-2xl">✓</span>
              </div>
              <h3 className="text-white text-xl mb-3 font-['Cormorant_Garamond',serif] italic tracking-tight">
                Activation Successful
              </h3>
              <p className="text-white/50 text-sm leading-relaxed mb-8 px-2">
                Your driver account is now active. You are being logged into the fleet dashboard.
              </p>
              <button
                type="button"
                onClick={() => navigate('/driver')}
                className="w-full py-4 rounded-md bg-[#C9A96E]/10 text-[#C9A96E] hover:bg-[#C9A96E]/20 hover:text-white transition-all duration-300 text-xs font-semibold tracking-[0.15em] uppercase cursor-pointer border border-[#C9A96E]/30"
              >
                Enter Fleet Dashboard
              </button>
            </motion.div>
          ) : (
            <motion.form
              variants={FORM_VARIANTS}
              initial="hidden"
              animate="visible"
              onSubmit={handleSubmit(onValid)}
              className="flex flex-col gap-6"
              noValidate
            >
              <div className="mb-2">
                <p className="text-white/50 text-xs text-center leading-relaxed">
                  Your application to the ExecutiveCab fleet has been approved. Please set a secure password to activate your driver account.
                </p>
              </div>

              <ValidatedInput
                label="Set Password"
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

              <div className="mt-2">
                <SubmitButton
                  label="Activate & Set Password"
                  loading={isSubmitting}
                  loadingText="[ ACTIVATING... ]"
                />
              </div>
            </motion.form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
