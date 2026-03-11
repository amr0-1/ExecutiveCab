import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, AlertTriangle, CreditCard, Scale, Clock, Ban } from 'lucide-react';
import Footer from '../components/Footer';
import './Terms.css';

/* ─── Framer presets — matches Home.jsx ──────────────────────────────────── */
const SPRING_HEAVY = { type: 'spring', stiffness: 300, damping: 30 };
const FADE_UP = {
  hidden:  { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { ...SPRING_HEAVY, staggerChildren: 0.12 } },
};
const FADE_ITEM = {
  hidden:  { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: SPRING_HEAVY },
};

/* ─── Reusable section wrapper ──────────────────────────────────────────── */
function RevealSection({ children, className = '' }) {
  return (
    <motion.section
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
      variants={FADE_UP}
    >
      {children}
    </motion.section>
  );
}

/* ─── Clause card ───────────────────────────────────────────────────────── */
function ClauseCard({ icon: Icon, number, title, children }) {
  return (
    <motion.div
      variants={FADE_ITEM}
      className="rounded-2xl p-8 border border-white/6 bg-white/2 hover:bg-white/4 hover:border-white/12 transition-all duration-500"
    >
      <div className="flex items-center gap-4 mb-5">
        <div className="w-10 h-10 rounded-xl bg-white/4 border border-white/8 flex items-center justify-center flex-shrink-0">
          <Icon className="w-4 h-4 text-champagne/60" strokeWidth={1.5} />
        </div>
        <div>
          <span className="font-mono text-[10px] text-white/15 tracking-wider block">
            Section {number}
          </span>
          <h3 className="font-sans text-sm font-bold tracking-[0.08em] uppercase text-platinum">
            {title}
          </h3>
        </div>
      </div>
      <p className="font-sans text-sm font-light text-white/25 leading-relaxed">
        {children}
      </p>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Terms of Service Page
   ═══════════════════════════════════════════════════════════════════════════ */
export default function Terms() {
  const navigate = useNavigate();

  return (
    <div className="terms-page">
      {/* ── Back Navigation ───────────────────────────────────────────────── */}
      <motion.nav
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-12 h-16 bg-black/80 backdrop-blur-lg border-b border-white/6"
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 font-sans text-xs font-medium tracking-[0.12em] uppercase text-white/40 hover:text-platinum transition-colors duration-300 cursor-pointer"
          whileHover={{ x: -2 }}
          whileTap={{ scale: 0.97 }}
          transition={SPRING_HEAVY}
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </motion.button>

        <div className="flex items-center gap-2">
          <span className="font-sans text-lg font-bold tracking-[0.18em] uppercase text-platinum">
            Executive
          </span>
          <span className="font-sans text-[10px] font-light tracking-[0.5em] uppercase text-white/30">
            Ride
          </span>
        </div>

        <div className="w-16" />
      </motion.nav>

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <div className="pt-32 pb-20 px-6 flex flex-col items-center text-center">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={FADE_UP}
          className="flex flex-col items-center"
        >
          <motion.span
            variants={FADE_ITEM}
            className="font-sans text-[10px] font-semibold tracking-[0.35em] uppercase text-champagne/40 mb-4"
          >
            Legal
          </motion.span>

          <motion.h1
            variants={FADE_ITEM}
            className="font-sans text-3xl md:text-5xl font-bold tracking-tight text-platinum leading-tight"
          >
            Terms of
            <br />
            <span className="text-white/30">Service</span>
          </motion.h1>

          <motion.div
            variants={FADE_ITEM}
            className="w-16 h-px my-8"
            style={{
              background: 'linear-gradient(90deg, transparent, rgba(200,191,176,0.35) 50%, transparent)',
            }}
          />

          <motion.p
            variants={FADE_ITEM}
            className="font-sans text-sm font-light text-white/25 max-w-lg leading-relaxed"
          >
            By using Executive Ride, you agree to these terms. Please read them carefully —
            they govern the relationship between you and our platform.
          </motion.p>

          <motion.span
            variants={FADE_ITEM}
            className="font-mono text-[10px] text-white/15 mt-4 tracking-wider"
          >
            Effective: March 2026
          </motion.span>
        </motion.div>
      </div>

      {/* ── Clauses ──────────────────────────────────────────────────────── */}
      <RevealSection className="px-6 pb-32 flex flex-col items-center">
        <motion.div
          variants={FADE_UP}
          className="flex flex-col gap-6 max-w-3xl w-full"
        >
          <ClauseCard icon={FileText} number="01" title="Acceptance of Terms">
            By accessing or using Executive Ride services, including our website and mobile
            application, you acknowledge that you have read, understood, and agree to be bound
            by these Terms of Service. If you do not agree, you must not use our services.
          </ClauseCard>

          <ClauseCard icon={Scale} number="02" title="Service Description">
            Executive Ride provides an on-demand premium transportation platform connecting
            riders with professional chauffeurs. We act as an intermediary and do not directly
            provide transportation services. All drivers are independent contractors.
          </ClauseCard>

          <ClauseCard icon={CreditCard} number="03" title="Payments & Pricing">
            Fares are calculated based on distance, time, vehicle tier, and demand. You agree to
            pay the fare displayed at the time of booking confirmation. Additional charges such as
            tolls, parking fees, and wait-time surcharges may apply. All payments are final unless
            a dispute is filed within 48 hours.
          </ClauseCard>

          <ClauseCard icon={Ban} number="04" title="Prohibited Conduct">
            Users must not: use the service for illegal activity; harass, threaten, or discriminate
            against drivers or other users; damage vehicles; transport hazardous materials; or
            attempt to circumvent our payment systems. Violations may result in permanent account
            suspension.
          </ClauseCard>

          <ClauseCard icon={AlertTriangle} number="05" title="Limitation of Liability">
            Executive Ride shall not be liable for indirect, incidental, or consequential damages
            arising from your use of the service. Our total liability shall not exceed the amount
            paid by you for the specific ride giving rise to the claim.
          </ClauseCard>

          <ClauseCard icon={Clock} number="06" title="Modifications">
            We reserve the right to modify these terms at any time. Material changes will be
            communicated via email or in-app notification at least 14 days before taking effect.
            Continued use of the service after changes constitutes acceptance.
          </ClauseCard>
        </motion.div>
      </RevealSection>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <Footer />
    </div>
  );
}
