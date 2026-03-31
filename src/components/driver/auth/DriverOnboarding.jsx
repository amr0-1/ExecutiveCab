import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowLeft, Upload, CheckCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import VerificationPending from './VerificationPending';
import {
  driverPersonalInfoSchema,
  vehicleInfoSchema,
  documentUploadSchema,
  ALLOWED_FILE_TYPES,
} from '../../../utils/validationSchemas';
import { ValidatedInput, FieldError } from '../../FormComponents';

/* ─── Framer presets — heavy machined feel ──────────────────────────────────── */
const SPRING = { type: 'spring', stiffness: 380, damping: 28 };

const SLIDE_VARIANTS = {
  enter: (dir) => ({ x: dir > 0 ? 260 : -260, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit:  (dir) => ({ x: dir < 0 ? 260 : -260, opacity: 0 }),
};

/* ─── Step indicator ───────────────────────────────────────────────────────── */
function StepIndicator({ current, total }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-6">
      {Array.from({ length: total }, (_, i) => (
        <motion.div
          key={i}
          className="h-0.5 rounded-full"
          animate={{
            width: i === current ? 28 : 12,
            backgroundColor:
              i === current
                ? 'rgba(247, 231, 206, 0.70)'
                : i < current
                  ? 'rgba(229, 228, 226, 0.35)'
                  : 'rgba(255, 255, 255, 0.10)',
          }}
          transition={SPRING}
        />
      ))}
    </div>
  );
}

/* ─── Upload component with real file picker ──────────────────────────────── */
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];

function DocUpload({ label, fileName, onSelect, error }) {
  const hasError = !!error;
  const inputId = `doc-upload-${label.toLowerCase().replace(/\s/g, '-')}`;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate MIME type
      if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        return; // Invalid file type, ignore
      }
      onSelect(file.name, file);
    }
  };

  return (
    <motion.div
      className="flex flex-col gap-1.5"
      animate={hasError ? { x: [-4, 4, -4, 4, 0], transition: { duration: 0.35, ease: 'easeInOut' } } : {}}
    >
      <label className="font-sans text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30">
        {label}
      </label>
      <input
        type="file"
        id={inputId}
        accept={ALLOWED_FILE_TYPES}
        onChange={handleFileChange}
        className="hidden"
      />
      <motion.label
        htmlFor={inputId}
        className={`w-full bg-black border border-dashed rounded-md px-4 py-4 flex items-center gap-3 cursor-pointer transition-colors ${
          hasError
            ? 'border-[#8B0000]/50 shadow-[inset_0_0_6px_rgba(139,0,0,0.15)]'
            : 'border-white/15 hover:border-[#dfd0b8]/30'
        }`}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        transition={SPRING}
      >
        <Upload className="w-4 h-4 text-white/25" strokeWidth={1.5} />
        <span className="font-sans text-xs text-white/40 tracking-wide truncate">
          {fileName || 'Tap to upload'}
        </span>
        {fileName && <CheckCircle className="w-3.5 h-3.5 text-[#dfd0b8]/60 ml-auto" />}
      </motion.label>
      <span className="font-sans text-[9px] text-white/25 tracking-wide">
        Accepted formats: JPG, PNG, PDF
      </span>
      <FieldError message={error} />
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════════
   DriverOnboarding — Multi-step onboarding slider
   Step 0: Personal Details (Name, Email)
   Step 1: Vehicle Information
   Step 2: Document Uploads
   Step 3: VerificationPending card
   ═══════════════════════════════════════════════════════════════════════════ */
export default function DriverOnboarding({ onComplete }) {
  const [step, setStep]           = useState(0);
  const [direction, setDirection] = useState(1);
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Store actual File objects for upload
  const [documentFiles, setDocumentFiles] = useState({
    license: null,
    registration: null,
    insurance: null,
  });

  const TOTAL_STEPS = 4;

  // Step 0 — personal info
  const personalForm = useForm({
    resolver: zodResolver(driverPersonalInfoSchema),
    defaultValues: { name: '', email: '' },
    mode: 'onTouched',
  });

  // Step 1 — vehicle info
  const vehicleForm = useForm({
    resolver: zodResolver(vehicleInfoSchema),
    defaultValues: { vehicleModel: '', vehicleType: '', plate: '' },
    mode: 'onTouched',
  });

  // Step 2 — document uploads
  const docForm = useForm({
    resolver: zodResolver(documentUploadSchema),
    defaultValues: { license: '', registration: '', insurance: '' },
    mode: 'onTouched',
  });

  async function goNext() {
    setSubmitError('');

    if (step === 0) {
      const valid = await personalForm.trigger();
      if (!valid) return;
    }

    if (step === 1) {
      const valid = await vehicleForm.trigger();
      if (!valid) return;
    }

    if (step === 2) {
      const valid = await docForm.trigger();
      if (!valid) return;

      // ── Submit to backend ─────────────────────────────────────────────────
      setIsSubmitting(true);
      try {
        const { name, email } = personalForm.getValues();
        const { vehicleModel, vehicleType, plate } = vehicleForm.getValues();

        // Create FormData for file upload
        const formData = new FormData();
        formData.append('name', name);
        formData.append('email', email);
        formData.append('vehicleModel', vehicleModel);
        formData.append('vehicleType', vehicleType);
        formData.append('plate', plate);

        // Append document files
        if (documentFiles.license) {
          formData.append('license', documentFiles.license);
        }
        if (documentFiles.registration) {
          formData.append('registration', documentFiles.registration);
        }
        if (documentFiles.insurance) {
          formData.append('insurance', documentFiles.insurance);
        }

        const res = await fetch('/api/auth/register-driver', {
          method: 'POST',
          body: formData,
          // Note: Don't set Content-Type header - browser will set it automatically with boundary
        });

        const json = await res.json();

        if (!res.ok) {
          setSubmitError(json.message || 'Registration failed. Please try again.');
          setIsSubmitting(false);
          return;
        }

        // Success — slide to verification screen
        setIsSubmitting(false);
        setDirection(1);
        setStep(3);
        return;
      } catch {
        setSubmitError('Network error — ensure backend is running.');
        setIsSubmitting(false);
        return;
      }
    }

    setDirection(1);
    setStep((s) => Math.min(s + 1, TOTAL_STEPS - 1));
  }

  function goBack() {
    setSubmitError('');
    setDirection(-1);
    setStep((s) => Math.max(s - 1, 0));
  }

  const STEP_TITLES = [
    'Your Details',
    'Vehicle Details',
    'Documents',
    'Almost There',
  ];

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center px-4 pointer-events-none">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm pointer-events-auto"
        onClick={onComplete}
      />

      <motion.div
        className="relative w-full max-w-md rounded-2xl overflow-hidden pointer-events-auto"
        style={{
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          boxShadow: '0 32px 80px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.04)',
        }}
        initial={{ opacity: 0, scale: 0.95, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 16 }}
        transition={SPRING}
      >
        <div className="px-6 pt-8 pb-6">
          {/* Header */}
          <div className="text-center mb-2">
            <span className="font-sans text-[10px] font-semibold tracking-[0.35em] uppercase text-[#C9A96E]/40">
              Driver Onboarding
            </span>
            <h2 className="font-['Cormorant_Garamond',serif] text-2xl font-semibold italic tracking-tight text-[#E8E8E8] mt-1.5">
              {STEP_TITLES[step]}
            </h2>
            <div
              className="mx-auto mt-3 h-px w-12"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(201,169,110,0.25) 50%, transparent)',
              }}
            />
          </div>

          {/* Step indicator */}
          <StepIndicator current={step} total={TOTAL_STEPS} />

          {/* Server error */}
          {submitError && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-300"
            >
              {submitError}
            </motion.div>
          )}

          {/* Animated slides */}
          <div className="relative overflow-hidden min-h-56">
            <AnimatePresence mode="wait" custom={direction}>
              {/* ── Step 0: Personal Details ─────────────────────────────── */}
              {step === 0 && (
                <motion.div
                  key="step-personal"
                  custom={direction}
                  variants={SLIDE_VARIANTS}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={SPRING}
                  className="flex flex-col gap-4"
                >
                  <p className="text-white/40 text-xs text-center leading-relaxed">
                    Join the ExecutiveCab fleet. Your account will be reviewed and you'll receive an activation link by email.
                  </p>
                  <ValidatedInput
                    label="Full Name"
                    type="text"
                    placeholder="John Doe"
                    error={personalForm.formState.errors.name?.message}
                    {...personalForm.register('name')}
                  />
                  <ValidatedInput
                    label="Email Address"
                    type="email"
                    placeholder="you@example.com"
                    error={personalForm.formState.errors.email?.message}
                    {...personalForm.register('email')}
                  />
                </motion.div>
              )}

              {/* ── Step 1: Vehicle Details ──────────────────────────────── */}
              {step === 1 && (
                <motion.div
                  key="step-vehicle"
                  custom={direction}
                  variants={SLIDE_VARIANTS}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={SPRING}
                  className="flex flex-col gap-4"
                >
                  <ValidatedInput
                    label="Vehicle Model"
                    placeholder="e.g. Mercedes E-Class"
                    error={vehicleForm.formState.errors.vehicleModel?.message}
                    {...vehicleForm.register('vehicleModel')}
                  />
                  <ValidatedInput
                    label="Vehicle Type"
                    placeholder="Sedan / SUV / Luxury"
                    error={vehicleForm.formState.errors.vehicleType?.message}
                    {...vehicleForm.register('vehicleType')}
                  />
                  <ValidatedInput
                    label="License Plate"
                    placeholder="GJ 03 AB 1234"
                    mono
                    error={vehicleForm.formState.errors.plate?.message}
                    {...vehicleForm.register('plate')}
                  />
                </motion.div>
              )}

              {/* ── Step 2: Document Uploads ─────────────────────────────── */}
              {step === 2 && (
                <motion.div
                  key="step-docs"
                  custom={direction}
                  variants={SLIDE_VARIANTS}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={SPRING}
                  className="flex flex-col gap-4"
                >
                  <DocUpload
                    label="Driving License"
                    fileName={docForm.watch('license')}
                    onSelect={(fname, file) => {
                      docForm.setValue('license', fname, { shouldValidate: true });
                      setDocumentFiles((prev) => ({ ...prev, license: file }));
                    }}
                    error={docForm.formState.errors.license?.message}
                  />
                  <DocUpload
                    label="Vehicle Registration"
                    fileName={docForm.watch('registration')}
                    onSelect={(fname, file) => {
                      docForm.setValue('registration', fname, { shouldValidate: true });
                      setDocumentFiles((prev) => ({ ...prev, registration: file }));
                    }}
                    error={docForm.formState.errors.registration?.message}
                  />
                  <DocUpload
                    label="Insurance Certificate"
                    fileName={docForm.watch('insurance')}
                    onSelect={(fname, file) => {
                      docForm.setValue('insurance', fname, { shouldValidate: true });
                      setDocumentFiles((prev) => ({ ...prev, insurance: file }));
                    }}
                    error={docForm.formState.errors.insurance?.message}
                  />
                </motion.div>
              )}

              {/* ── Step 3: Verification Pending ────────────────────────── */}
              {step === 3 && (
                <motion.div
                  key="step-pending"
                  custom={direction}
                  variants={SLIDE_VARIANTS}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={SPRING}
                >
                  <VerificationPending onDone={onComplete} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Navigation buttons — hidden on the final pending screen */}
          {step < 3 && (
            <div className="flex items-center justify-between mt-6">
              {step > 0 ? (
                <motion.button
                  type="button"
                  onClick={goBack}
                  disabled={isSubmitting}
                  className="font-sans text-[10px] font-medium tracking-[0.14em] uppercase px-5 py-3 rounded-full border border-white/12 text-white/40 hover:text-white/70 hover:border-white/25 transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-30"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING}
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </motion.button>
              ) : (
                <div />
              )}

              <motion.button
                type="button"
                onClick={goNext}
                disabled={isSubmitting}
                className="font-sans text-[10px] font-medium tracking-[0.14em] uppercase px-6 py-3 rounded-full border border-[#dfd0b8]/25 text-[#dfd0b8]/70 hover:text-[#dfd0b8] hover:border-[#dfd0b8]/50 transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                transition={SPRING}
              >
                {isSubmitting
                  ? '[ SUBMITTING... ]'
                  : step === 2
                    ? 'Submit Application'
                    : (<>Continue <ArrowRight className="w-3.5 h-3.5" /></>)
                }
              </motion.button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
