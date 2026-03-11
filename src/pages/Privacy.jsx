import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Eye, Database, Lock, UserCheck, Globe } from 'lucide-react';
import Footer from '../components/Footer';
import './Privacy.css';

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

/* ─── Policy clause card ────────────────────────────────────────────────── */
function PolicyCard({ icon: Icon, title, children }) {
  return (
    <motion.div
      variants={FADE_ITEM}
      className="rounded-2xl p-8 border border-white/6 bg-white/2 hover:bg-white/4 hover:border-white/12 transition-all duration-500"
    >
      <div className="w-10 h-10 rounded-xl bg-white/4 border border-white/8 flex items-center justify-center mb-6">
        <Icon className="w-4 h-4 text-champagne/60" strokeWidth={1.5} />
      </div>
      <h3 className="font-sans text-sm font-bold tracking-[0.08em] uppercase text-platinum mb-3">
        {title}
      </h3>
      <p className="font-sans text-sm font-light text-white/25 leading-relaxed">
        {children}
      </p>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Privacy Policy Page
   ═══════════════════════════════════════════════════════════════════════════ */
export default function Privacy() {
  const navigate = useNavigate();

  return (
    <div className="privacy-page">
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
            Privacy
            <br />
            <span className="text-white/30">Policy</span>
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
            Your privacy is paramount. We are committed to safeguarding your personal information
            with the same precision we apply to every ride.
          </motion.p>

          <motion.span
            variants={FADE_ITEM}
            className="font-mono text-[10px] text-white/15 mt-4 tracking-wider"
          >
            Last updated: March 2026
          </motion.span>
        </motion.div>
      </div>

      {/* ── Policy Sections ──────────────────────────────────────────────── */}
      <RevealSection className="px-6 pb-20 flex flex-col items-center">
        <motion.div
          variants={FADE_UP}
          className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl w-full"
        >
          <PolicyCard icon={Database} title="Information We Collect">
            We collect information you provide directly — name, email, phone number, and payment
            details — as well as usage data such as ride history, location data during active rides,
            and device information to improve service quality.
          </PolicyCard>

          <PolicyCard icon={Eye} title="How We Use Your Data">
            Your data is used to facilitate ride bookings, process payments, improve our algorithms,
            and provide customer support. We analyze anonymized usage patterns to enhance the
            overall service experience.
          </PolicyCard>

          <PolicyCard icon={Shield} title="Data Protection">
            All personal data is encrypted in transit and at rest using industry-standard AES-256
            encryption. Our infrastructure is SOC 2 Type II compliant, and we conduct regular
            security audits to identify and mitigate vulnerabilities.
          </PolicyCard>

          <PolicyCard icon={Lock} title="Data Sharing">
            We do not sell your personal information. Data is shared only with drivers assigned to
            your ride (name and pickup location), payment processors, and when legally required.
            All third-party partners adhere to strict confidentiality agreements.
          </PolicyCard>

          <PolicyCard icon={UserCheck} title="Your Rights">
            You have the right to access, modify, or delete your personal data at any time through
            your account settings or by contacting our privacy team. We will respond to all
            requests within 30 business days.
          </PolicyCard>

          <PolicyCard icon={Globe} title="Cookies & Tracking">
            We use essential cookies for authentication and session management. Analytics cookies
            are used only with your consent to understand how our service is used. You can manage
            cookie preferences through your browser settings.
          </PolicyCard>
        </motion.div>
      </RevealSection>

      {/* ── Contact for Privacy ──────────────────────────────────────────── */}
      <RevealSection className="px-6 pb-32 flex justify-center">
        <motion.div
          variants={FADE_ITEM}
          className="text-center max-w-lg"
        >
          <p className="font-sans text-sm font-light text-white/25 leading-relaxed">
            For privacy-related inquiries, contact our Data Protection Officer at{' '}
            <span className="text-champagne/50">privacy@executiveride.com</span>
          </p>
        </motion.div>
      </RevealSection>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <Footer />
    </div>
  );
}
