import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowLeft, Car, FileText, Upload, CheckCircle } from 'lucide-react';
import VerificationPending from './VerificationPending';

/* ─── Framer presets — heavy machined feel ──────────────────────────────────── */
const SPRING = { type: 'spring', stiffness: 380, damping: 28 };

const SLIDE_VARIANTS = {
  enter: (dir) => ({ x: dir > 0 ? 260 : -260, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit:  (dir) => ({ x: dir < 0 ? 260 : -260, opacity: 0 }),
};

const FIELD_VARIANTS = {
  hidden:  { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: SPRING },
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

/* ─── Input field (mirrors AuthModal styling) ──────────────────────────────── */
function OnboardingInput({ label, placeholder, value, onChange, mono }) {
  return (
    <motion.div variants={FIELD_VARIANTS} className="flex flex-col gap-1.5">
      <label className="font-sans text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30">
        {label}
      </label>
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full bg-black border border-white/20 rounded-md px-4 py-3 text-white placeholder-white/40 focus:border-[#dfd0b8] focus:outline-none text-sm font-light tracking-wide ${
          mono ? "font-['JetBrains_Mono',monospace] tracking-[0.14em]" : 'font-sans'
        }`}
      />
    </motion.div>
  );
}

/* ─── Upload placeholder ───────────────────────────────────────────────────── */
function DocUpload({ label, fileName, onSelect }) {
  return (
    <motion.div variants={FIELD_VARIANTS} className="flex flex-col gap-1.5">
      <label className="font-sans text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30">
        {label}
      </label>
      <motion.button
        type="button"
        onClick={() => onSelect(`${label.toLowerCase().replace(/\s/g, '_')}_mock.pdf`)}
        className="w-full bg-black border border-dashed border-white/15 rounded-md px-4 py-4 flex items-center gap-3 cursor-pointer hover:border-[#dfd0b8]/30 transition-colors"
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        transition={SPRING}
      >
        <Upload className="w-4 h-4 text-white/25" strokeWidth={1.5} />
        <span className="font-sans text-xs text-white/40 tracking-wide">
          {fileName || 'Tap to upload'}
        </span>
        {fileName && <CheckCircle className="w-3.5 h-3.5 text-[#dfd0b8]/60 ml-auto" />}
      </motion.button>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════════
   DriverOnboarding — Multi-step onboarding slider
   Step 0: Vehicle Information
   Step 1: Document Uploads
   Step 2: VerificationPending card
   ═══════════════════════════════════════════════════════════════════════════ */
export default function DriverOnboarding({ onComplete }) {
  const [step, setStep]         = useState(0);
  const [direction, setDirection] = useState(1);

  // Step 0 — vehicle info
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleType, setVehicleType]   = useState('');
  const [plate, setPlate]               = useState('');

  // Step 1 — document uploads (mock file names)
  const [license, setLicense]         = useState('');
  const [registration, setRegistration] = useState('');
  const [insurance, setInsurance]       = useState('');

  const TOTAL_STEPS = 3;

  function goNext() {
    setDirection(1);
    setStep((s) => Math.min(s + 1, TOTAL_STEPS - 1));
  }
  function goBack() {
    setDirection(-1);
    setStep((s) => Math.max(s - 1, 0));
  }

  return (
    <div className="fixed inset-0 z-9999 flex items-end justify-center px-4 pb-6 pointer-events-none">
      <motion.div
        className="relative w-full max-w-105 rounded-2xl overflow-hidden pointer-events-auto"
        style={{
          background: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          boxShadow: '0 32px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.04)',
        }}
        initial={{ opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 60 }}
        transition={SPRING}
      >
        <div className="px-6 pt-8 pb-6">
          {/* Header */}
          <div className="text-center mb-2">
            <span className="font-sans text-[10px] font-semibold tracking-[0.35em] uppercase text-champagne/40">
              Driver Onboarding
            </span>
            <h2 className="font-sans text-xl font-bold tracking-tight text-platinum mt-1.5">
              {step === 0 && 'Vehicle Details'}
              {step === 1 && 'Documents'}
              {step === 2 && 'Almost There'}
            </h2>
            <div
              className="mx-auto mt-3 h-px w-12"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(229,228,226,0.3) 50%, transparent)',
              }}
            />
          </div>

          {/* Step indicator */}
          <StepIndicator current={step} total={TOTAL_STEPS} />

          {/* Animated slides */}
          <div className="relative overflow-hidden min-h-65">
            <AnimatePresence mode="wait" custom={direction}>
              {step === 0 && (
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
                  <OnboardingInput
                    label="Vehicle Model"
                    placeholder="e.g. Mercedes E-Class"
                    value={vehicleModel}
                    onChange={setVehicleModel}
                  />
                  <OnboardingInput
                    label="Vehicle Type"
                    placeholder="Sedan / SUV / Luxury"
                    value={vehicleType}
                    onChange={setVehicleType}
                  />
                  <OnboardingInput
                    label="License Plate"
                    placeholder="GJ 03 AB 1234"
                    value={plate}
                    onChange={setPlate}
                    mono
                  />
                </motion.div>
              )}

              {step === 1 && (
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
                    fileName={license}
                    onSelect={setLicense}
                  />
                  <DocUpload
                    label="Vehicle Registration"
                    fileName={registration}
                    onSelect={setRegistration}
                  />
                  <DocUpload
                    label="Insurance Certificate"
                    fileName={insurance}
                    onSelect={setInsurance}
                  />
                </motion.div>
              )}

              {step === 2 && (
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

          {/* Navigation buttons */}
          {step < 2 && (
            <div className="flex items-center justify-between mt-6">
              {step > 0 ? (
                <motion.button
                  type="button"
                  onClick={goBack}
                  className="font-sans text-[10px] font-medium tracking-[0.14em] uppercase px-5 py-3 rounded-full border border-white/12 text-white/40 hover:text-white/70 hover:border-white/25 transition-all cursor-pointer flex items-center gap-1.5"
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
                className="font-sans text-[10px] font-medium tracking-[0.14em] uppercase px-6 py-3 rounded-full border border-[#dfd0b8]/25 text-[#dfd0b8]/70 hover:text-[#dfd0b8] hover:border-[#dfd0b8]/50 transition-all cursor-pointer flex items-center gap-1.5"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                transition={SPRING}
              >
                Continue <ArrowRight className="w-3.5 h-3.5" />
              </motion.button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
