import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { Shield, Clock, Star, ChevronDown, Phone, Mail, MapPin, ArrowRight } from 'lucide-react';
import AuthModal from './auth/AuthModal';
import Footer from './Footer';
import { getUser, normalizeRole } from '../utils/devAuth';
import { logout } from '../utils/logout';
import './Home.css';

/* ─── Framer Motion presets — heavy, physical, premium ─────────────────────── */
const SPRING_HEAVY = { type: 'spring', stiffness: 300, damping: 30 };
const FADE_UP = {
  hidden:  { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { ...SPRING_HEAVY, staggerChildren: 0.12 } },
};
const FADE_ITEM = {
  hidden:  { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: SPRING_HEAVY },
};

/* ─── Reusable section wrapper with scroll-triggered reveal ────────────────── */
function RevealSection({ children, className = '', id }) {
  return (
    <motion.section
      id={id}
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

/* ─── Grain texture overlay ────────────────────────────────────────────────── */
function GrainOverlay() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-999 opacity-[0.03]"
      aria-hidden="true"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.06'/%3E%3C/svg%3E")`,
        backgroundSize: '180px 180px',
      }}
    />
  );
}

/* ─── Navigation bar ───────────────────────────────────────────────────────── */
function LandingNav({ onAuthOpen }) {
  const navigate = useNavigate();
  const user = getUser();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const el = document.getElementById('landing-scroll');
    if (!el) return;
    const handler = () => setScrolled(el.scrollTop > 60);
    el.addEventListener('scroll', handler, { passive: true });
    return () => el.removeEventListener('scroll', handler);
  }, []);

  return (
    <motion.nav
      className={`fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-12 h-16 transition-all duration-500 ${
        scrolled
          ? 'bg-black/80 backdrop-blur-lg border-b border-white/6'
          : 'bg-transparent'
      }`}
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Brand */}
      <div className="flex items-center gap-2">
        <span className="font-sans text-lg font-bold tracking-[0.18em] uppercase text-platinum">
          Executive
        </span>
        <span className="font-sans text-[10px] font-light tracking-[0.5em] uppercase text-white/30">
          Ride
        </span>
      </div>

      {/* Links */}
      <div className="hidden md:flex items-center gap-8">
        {['About', 'Services', 'Contact'].map((label) => (
          <a
            key={label}
            href={`#${label.toLowerCase()}`}
            className="font-sans text-xs font-medium tracking-[0.12em] uppercase text-white/40 hover:text-platinum transition-colors duration-300"
          >
            {label}
          </a>
        ))}
      </div>

      {/* Auth CTA */}
      {user ? (
        <motion.button
          onClick={() => logout()}
          className="font-sans text-xs font-medium tracking-[0.14em] uppercase px-6 py-2.5 rounded-full border border-white/15 text-white/50 hover:text-white/80 hover:border-white/30 transition-all duration-300"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          transition={SPRING_HEAVY}
        >
          Sign Out
        </motion.button>
      ) : (
        <motion.button
  onClick={onAuthOpen}
  className="font-sans text-xs font-medium tracking-[0.14em] uppercase px-6 py-2.5 rounded-full border border-[#dfd0b8]/25 text-[#dfd0b8]/70 hover:text-[#dfd0b8] hover:border-[#dfd0b8]/50 hover:bg-[#dfd0b8]/5 transition-all duration-300"
  whileHover={{ scale: 1.03 }}
  whileTap={{ scale: 0.97 }}
  transition={SPRING_HEAVY}
>
  Sign In
</motion.button>
      )}
    </motion.nav>
  );
}

/* ─── Hero section ─────────────────────────────────────────────────────────── */
function HeroSection({ onAuthOpen, onEnterApp }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    container: { current: document.getElementById('landing-scroll') },
    offset: ['start start', 'end start'],
  });
  const heroOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.7], [1, 1.05]);

  return (
    <motion.div
      ref={ref}
      className="relative min-h-screen flex flex-col items-center justify-center px-6"
      style={{ opacity: heroOpacity, scale: heroScale }}
    >
      {/* Radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background: 'radial-gradient(ellipse 60% 40% at 50% 40%, rgba(229,228,226,0.04) 0%, transparent 70%)',
        }}
      />

      <motion.div
        className="relative z-10 flex flex-col items-center text-center max-w-3xl"
        initial="hidden"
        animate="visible"
        variants={FADE_UP}
      >
        {/* Rule */}
        <motion.div
          variants={FADE_ITEM}
          className="w-24 h-px mb-8"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(229,228,226,0.4) 50%, transparent)',
          }}
        />

        {/* Wordmark */}
        <motion.h1
          variants={FADE_ITEM}
          className="font-sans font-black tracking-[0.2em] uppercase leading-none"
          style={{
            fontSize: 'clamp(48px, 12vw, 96px)',
            background: 'linear-gradient(165deg, #e8e4df 0%, #c8bfb0 25%, #f0ece6 45%, #b8a99a 62%, #d4cdc4 78%, #f2efe9 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.6))',
          }}
        >
          Executive
        </motion.h1>

        <motion.span
          variants={FADE_ITEM}
          className="font-sans text-sm md:text-base font-light tracking-[0.6em] uppercase text-white/30 mt-1"
        >
          Ride
        </motion.span>

        {/* Rule */}
        <motion.div
          variants={FADE_ITEM}
          className="w-16 h-px my-8"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(200,191,176,0.35) 50%, transparent)',
          }}
        />

        {/* Tagline */}
        <motion.p
          variants={FADE_ITEM}
          className="font-sans text-sm md:text-base font-light tracking-[0.06em] text-white/25 max-w-md"
        >
          Precision transport.{' '}
          <span className="text-champagne/50">Zero compromise.</span>
        </motion.p>

        {/* CTA Buttons */}
        <motion.div id="ride-section" variants={FADE_ITEM} className="flex flex-row flex-wrap items-center justify-center gap-6 mt-8 w-full">
          <motion.a
            onClick={() => {
              const user = getUser();
              if (user) {
                // Authenticated — route by role instead of opening auth modal
                onEnterApp?.(user.role);
              } else {
                onAuthOpen();
              }
            }}
            className="font-sans text-xs font-medium tracking-[0.14em] uppercase px-8 py-4 rounded-full border border-[#dfd0b8]/25 text-[#dfd0b8]/70 hover:text-[#dfd0b8] hover:border-[#dfd0b8]/50 transition-all duration-300 flex items-center justify-center gap-2"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            transition={SPRING_HEAVY}
          >
            Book Your Ride
          </motion.a>

          <motion.a
            href="#about"
            className="font-sans text-xs font-medium tracking-[0.14em] uppercase px-8 py-4 rounded-full border border-white/15 text-white/50 hover:text-platinum hover:border-white/25 transition-all duration-300 flex items-center gap-2"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            transition={SPRING_HEAVY}
          >
            Learn More
          </motion.a>
        </motion.div>
      </motion.div>

      {/* Scroll indicator */}
      <motion.div
        className="absolute bottom-10 flex flex-col items-center gap-2"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <span className="font-sans text-[9px] font-medium tracking-[0.2em] uppercase text-white/15">
          Scroll
        </span>
        <ChevronDown className="w-4 h-4 text-white/15" />
      </motion.div>
    </motion.div>
  );
}

/* ─── About section ────────────────────────────────────────────────────────── */
function AboutSection() {
  const pillars = [
    {
      icon: Shield,
      title: 'Uncompromising Safety',
      desc: 'Every vehicle is armored-grade certified. Real-time monitoring. Background-verified chauffeurs with military-grade protocols.',
    },
    {
      icon: Clock,
      title: 'Precision Timing',
      desc: 'Guaranteed arrival windows. AI-predicted routing ensures zero delays. Your schedule is non-negotiable — and so is ours.',
    },
    {
      icon: Star,
      title: 'White-Glove Service',
      desc: 'Curated fleet of executive sedans and luxury SUVs. Climate-controlled cabins. Complimentary amenities at every tier.',
    },
  ];

  return (
    <RevealSection
      id="about"
      className="relative py-32 md:py-44 px-6 flex flex-col items-center"
    >
      {/* Subtle divider glow */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-125 h-px"
        style={{
          background: 'linear-gradient(90deg, transparent, rgba(229,228,226,0.08) 50%, transparent)',
        }}
      />

      <motion.span
        variants={FADE_ITEM}
        className="font-sans text-[10px] font-semibold tracking-[0.35em] uppercase text-champagne/40 mb-4"
      >
        About Us
      </motion.span>

      <motion.h2
        variants={FADE_ITEM}
        className="font-sans text-3xl md:text-5xl font-bold tracking-tight text-platinum text-center max-w-2xl leading-tight"
      >
        Engineered for those who
        <br />
        <span className="text-white/30">refuse to settle.</span>
      </motion.h2>

      <motion.p
        variants={FADE_ITEM}
        className="font-sans text-sm font-light text-white/25 max-w-xl text-center mt-6 leading-relaxed"
      >
        Executive Ride was forged from a singular conviction: elite transport should feel like
        an extension of the executive suite — seamless, secure, and unquestionably premium.
        We don't merely drive. We deliver certainty.
      </motion.p>

      {/* Pillars */}
      <motion.div
        variants={FADE_UP}
        className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 max-w-5xl w-full"
      >
        {pillars.map((p) => (
          <motion.div
            key={p.title}
            variants={FADE_ITEM}
            className="group relative rounded-2xl p-8 border border-white/6 bg-white/2 hover:bg-white/4 hover:border-white/12 transition-all duration-500"
          >
            {/* Icon */}
            <div className="w-10 h-10 rounded-xl bg-white/4 border border-white/8 flex items-center justify-center mb-6">
              <p.icon className="w-4 h-4 text-champagne/60" strokeWidth={1.5} />
            </div>
            <h3 className="font-sans text-sm font-bold tracking-[0.08em] uppercase text-platinum mb-3">
              {p.title}
            </h3>
            <p className="font-sans text-sm font-light text-white/25 leading-relaxed">
              {p.desc}
            </p>
          </motion.div>
        ))}
      </motion.div>
    </RevealSection>
  );
}

/* ─── Services / Fleet section ─────────────────────────────────────────────── */
function ServicesSection() {
  const tiers = [
    {
      name: 'Executive Sedan',
      subtitle: 'The benchmark',
      price: 'From ₹850',
      image: '/public/images/executive sedan.jpg'
    },
    {
      name: 'Executive SUV',
      subtitle: 'Presence redefined',
      price: 'From ₹1200',
      image: '/public/images/executive suv.jpg'
    },
    {
      name: 'Luxury Elite',
      subtitle: 'Elevated prestige',
      price: 'From ₹2400',
      image: '/public/images/luxury elite.jpg'
    },
  ];

  return (
    <RevealSection
      id="services"
      className="relative py-32 md:py-44 px-6 flex flex-col items-center"
    >
      <motion.span
        variants={FADE_ITEM}
        className="font-sans text-[10px] font-semibold tracking-[0.35em] uppercase text-champagne/40 mb-4"
      >
        The Fleet
      </motion.span>

      <motion.h2
        variants={FADE_ITEM}
        className="font-sans text-3xl md:text-5xl font-bold tracking-tight text-platinum text-center max-w-2xl leading-tight"
      >
        Select your
        <br />
        <span className="text-white/30">command vehicle.</span>
      </motion.h2>

      <motion.div
        variants={FADE_UP}
        className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 max-w-5xl w-full"
      >
        {tiers.map((t) => (
          <motion.div
            key={t.name}
            variants={FADE_ITEM}
            className="group relative rounded-2xl overflow-hidden border border-white/6 bg-charcoal hover:border-white/12 transition-all duration-500"
          >
            {/* Vehicle Image */}
            <div className="h-48 overflow-hidden">
              <img
                src={t.image}
                alt={t.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div
                className="absolute inset-0 opacity-80"
                style={{
                  background: 'linear-gradient(to top, var(--charcoal, #111111), transparent 72%)',
                }}
              />
            </div>

            <div className="p-6">
              <h3 className="font-sans text-base font-bold tracking-[0.06em] text-platinum">
                {t.name}
              </h3>
              <p className="font-sans text-xs font-light text-white/25 mt-1 tracking-[0.04em]">
                {t.subtitle}
              </p>

              <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/6">
                <span className="font-mono text-xs font-medium text-champagne/50 tracking-wider">
                  {t.price}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-white/20 group-hover:text-platinum group-hover:translate-x-1 transition-all duration-300" />
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </RevealSection>
  );
}

/* ─── Contact section ──────────────────────────────────────────────────────── */
function ContactSection() {
  return (
    <RevealSection
      id="contact"
      className="relative py-32 md:py-44 px-6 flex flex-col items-center"
    >
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-125 h-px"
        style={{
          background: 'linear-gradient(90deg, transparent, rgba(229,228,226,0.08) 50%, transparent)',
        }}
      />

      <motion.span
        variants={FADE_ITEM}
        className="font-sans text-[10px] font-semibold tracking-[0.35em] uppercase text-champagne/40 mb-4"
      >
        Contact Us
      </motion.span>

      <motion.h2
        variants={FADE_ITEM}
        className="font-sans text-3xl md:text-5xl font-bold tracking-tight text-platinum text-center max-w-2xl leading-tight"
      >
        Ready when
        <br />
        <span className="text-white/30">you are.</span>
      </motion.h2>

      <motion.p
        variants={FADE_ITEM}
        className="font-sans text-sm font-light text-white/25 max-w-lg text-center mt-6 leading-relaxed"
      >
        Our concierge team operates around the clock. Whether you need a standing reservation
        or an immediate dispatch, we're one message away.
      </motion.p>

      {/* Contact cards */}
      <motion.div
        variants={FADE_UP}
        className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16 max-w-4xl w-full"
      >
        {[
          { icon: Phone, label: 'Direct Line', value: '+1 (800) 900-EXEC' },
          { icon: Mail, label: 'Email', value: 'concierge@executiveride.com' },
          { icon: MapPin, label: 'Headquarters', value: 'Manhattan, New York' },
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
          </motion.div>
        ))}
      </motion.div>
    </RevealSection>
  );
}


/* ═══════════════════════════════════════════════════════════════════════════════
   Home — Landing Page
   ═══════════════════════════════════════════════════════════════════════════ */
export default function Home({ onEnter, onAuthSuccess, onLaunchDriverOnboarding, initialAuthOpen = false, initialAuthMode = 'login' }) {
  const [authOpen, setAuthOpen] = useState(initialAuthOpen);
  const [visible, setVisible]   = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const t = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(t);
  }, []);

  // Scroll to a section when navigated with state.scrollTo
  useEffect(() => {
    if (location.state?.scrollTo) {
      setTimeout(() => {
        document.getElementById(location.state.scrollTo)
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
      window.history.replaceState({}, '');
    }
  }, [location.state]);

  function handleAuthOpen() {
    setAuthOpen(true);
  }

  function handleAuthClose() {
    setAuthOpen(false);
  }

  function handleAuthSuccess(role) {
    setAuthOpen(false);
    const normalizedRole = normalizeRole(role);

    if (onAuthSuccess) {
      onAuthSuccess(normalizedRole);
      return;
    }

    const returnTo = location.state?.returnTo;
    if (returnTo) {
      navigate(returnTo, { replace: true });
      return;
    }

    const ROLE_HOME = {
      super_admin: '/admin',
      admin: '/admin',
      driver: '/driver',
      user: '/app',
    };

    navigate(ROLE_HOME[normalizedRole] || '/app', { replace: true });
  }

  return (
    <div
  id="landing-scroll"
  className={`landing-root ${visible ? 'landing-root--visible' : ''}`}
  style={{
    position: 'fixed',
    inset: 0,
    zIndex: 100,
    background: '#000',
    overflowY: 'auto',
    overflowX: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  }}
>
      <GrainOverlay />
      <LandingNav onAuthOpen={handleAuthOpen} />

      <div style={{ flex: 1 }}>
  <HeroSection onAuthOpen={handleAuthOpen} onEnterApp={(role) => {
    const ROLE_HOME = {
      super_admin: '/admin',
      admin: '/admin',
      driver: '/driver',
      user: '/app',
    };
    if (onAuthSuccess) {
      // Let App.jsx handle the routing via its own callback
      onAuthSuccess(role);
    } else {
      navigate(ROLE_HOME[role] || '/app', { replace: true });
    }
  }} />
  <AboutSection />
  <ServicesSection />
  <ContactSection />
</div>

<Footer onDriverSignup={onLaunchDriverOnboarding} />

      {/* Auth Modal */}
      <AnimatePresence>
        {authOpen && (
          <AuthModal
            onClose={handleAuthClose}
            onSuccess={handleAuthSuccess}
            initialMode={initialAuthMode}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
