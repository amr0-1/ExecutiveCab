import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, MessageCircle, Phone, Mail, Clock, ChevronDown } from 'lucide-react';
import Footer from '../components/Footer';
import './Support.css';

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

/* ─── FAQ Accordion Item ────────────────────────────────────────────────── */
function FAQItem({ question, answer, isOpen, onToggle }) {
  return (
    <motion.div
      variants={FADE_ITEM}
      className="border border-white/6 rounded-2xl overflow-hidden bg-white/2 hover:border-white/12 transition-all duration-500"
    >
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-6 text-left cursor-pointer"
      >
        <span className="font-sans text-sm font-medium text-platinum/80 tracking-wide pr-4">
          {question}
        </span>
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={SPRING_HEAVY}
        >
          <ChevronDown className="w-4 h-4 text-white/30 flex-shrink-0" />
        </motion.div>
      </button>
      <motion.div
        initial={false}
        animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="overflow-hidden"
      >
        <p className="px-6 pb-6 font-sans text-sm font-light text-white/25 leading-relaxed">
          {answer}
        </p>
      </motion.div>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Support Page
   ═══════════════════════════════════════════════════════════════════════════ */

const FAQ_DATA = [
  {
    q: 'How do I book a ride?',
    a: 'Sign in to your account, enter your pickup location and destination, select your preferred vehicle tier, and confirm your booking. Our system will match you with a nearby driver within minutes.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'We accept all major credit and debit cards, UPI, net banking, and corporate billing accounts. Payment is processed securely through our encrypted payment gateway.',
  },
  {
    q: 'How can I cancel a ride?',
    a: 'You can cancel a ride from the active journey screen before the driver arrives. Cancellation within 2 minutes of booking is free. After that, a nominal cancellation fee may apply.',
  },
  {
    q: 'What safety measures are in place?',
    a: 'All our drivers undergo thorough background checks. Every ride is GPS-tracked in real-time, and you can share your ETA with trusted contacts. Our vehicles meet stringent safety certifications.',
  },
  {
    q: 'How do I become a driver?',
    a: 'Click on "Become an Executive Driver" in the footer or sign up as a driver through our registration flow. You\'ll need to provide vehicle details, a valid driving license, vehicle registration, and insurance documents.',
  },
  {
    q: 'What if I left something in the vehicle?',
    a: 'Contact our support team immediately via phone or email. We will coordinate with your driver to retrieve and return your belongings as quickly as possible.',
  },
];

export default function Support() {
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState(null);

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  return (
    <div className="support-page">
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
            Support Center
          </motion.span>

          <motion.h1
            variants={FADE_ITEM}
            className="font-sans text-3xl md:text-5xl font-bold tracking-tight text-platinum leading-tight"
          >
            How can we
            <br />
            <span className="text-white/30">help you?</span>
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
            className="font-sans text-sm font-light text-white/25 max-w-md leading-relaxed"
          >
            Our dedicated concierge team is available around the clock to ensure your
            experience remains flawless.
          </motion.p>
        </motion.div>
      </div>

      {/* ── Contact Channels ─────────────────────────────────────────────── */}
      <RevealSection className="px-6 pb-20 flex flex-col items-center">
        <motion.div
          variants={FADE_UP}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl w-full"
        >
          {[
            { icon: Phone, label: 'Direct Line', value: '+1 (800) 900-EXEC', sub: '24/7 Priority Support' },
            { icon: Mail, label: 'Email', value: 'concierge@executiveride.com', sub: 'Response within 1 hour' },
            { icon: MessageCircle, label: 'Live Chat', value: 'In-App Messaging', sub: 'Instant connection' },
          ].map((c) => (
            <motion.div
              key={c.label}
              variants={FADE_ITEM}
              className="flex flex-col items-center text-center p-8 rounded-2xl border border-white/6 bg-white/2 hover:bg-white/4 hover:border-white/12 transition-all duration-500"
            >
              <div className="w-10 h-10 rounded-xl bg-white/4 border border-white/8 flex items-center justify-center mb-5">
                <c.icon className="w-4 h-4 text-champagne/60" strokeWidth={1.5} />
              </div>
              <span className="font-sans text-[10px] font-semibold tracking-[0.25em] uppercase text-white/30 mb-2">
                {c.label}
              </span>
              <span className="font-sans text-sm font-medium text-platinum/80">
                {c.value}
              </span>
              <span className="font-sans text-[10px] font-light text-white/20 mt-1">
                {c.sub}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </RevealSection>

      {/* ── Response Time Banner ──────────────────────────────────────────── */}
      <RevealSection className="px-6 pb-20 flex justify-center">
        <motion.div
          variants={FADE_ITEM}
          className="flex items-center gap-4 px-8 py-5 rounded-2xl border border-white/6 bg-white/2 max-w-lg w-full"
        >
          <div className="w-10 h-10 rounded-xl bg-white/4 border border-white/8 flex items-center justify-center flex-shrink-0">
            <Clock className="w-4 h-4 text-champagne/60" strokeWidth={1.5} />
          </div>
          <div>
            <span className="font-sans text-sm font-medium text-platinum/80 block">
              Average Response Time
            </span>
            <span className="font-sans text-xs font-light text-white/25">
              Under 15 minutes for all priority requests
            </span>
          </div>
        </motion.div>
      </RevealSection>

      {/* ── FAQ Section ──────────────────────────────────────────────────── */}
      <RevealSection className="px-6 pb-32 flex flex-col items-center">
        <motion.span
          variants={FADE_ITEM}
          className="font-sans text-[10px] font-semibold tracking-[0.35em] uppercase text-champagne/40 mb-4"
        >
          FAQ
        </motion.span>

        <motion.h2
          variants={FADE_ITEM}
          className="font-sans text-2xl md:text-4xl font-bold tracking-tight text-platinum text-center mb-12"
        >
          Frequently Asked <span className="text-white/30">Questions</span>
        </motion.h2>

        <motion.div
          variants={FADE_UP}
          className="flex flex-col gap-3 max-w-2xl w-full"
        >
          {FAQ_DATA.map((faq, i) => (
            <FAQItem
              key={i}
              question={faq.q}
              answer={faq.a}
              isOpen={openFaq === i}
              onToggle={() => toggleFaq(i)}
            />
          ))}
        </motion.div>
      </RevealSection>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <Footer />
    </div>
  );
}
