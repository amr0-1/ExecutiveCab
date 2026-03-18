import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './GlobalNavigationBar.css';

// ─── Nav link definitions ─────────────────────────────────────────────────────
const NAV_LINKS = [
  { id: 'home',  label: 'Home',  phase: 'home'      },
  { id: 'ride',  label: 'Ride',  phase: 'discovery' },
];

// Map the current app phase to which nav link should be "active"
function resolveActiveId(phase) {
  if (phase === 'home') return 'home';
  if (['discovery', 'estimation', 'matching', 'active', 'driverInfo'].includes(phase)) return 'ride';
  return 'ride';
}

// ─── Public component ─────────────────────────────────────────────────────────
export default function GlobalNavigationBar({ phase, onNavigate }) {
  const [hoveredId, setHoveredId] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const navLinks = NAV_LINKS;
  const activeId = resolveActiveId(phase);
  // Underline follows the hovered link; falls back to the active link when idle
  const indicatorOwnerId = hoveredId ?? activeId;

  return (
    <>
      <motion.nav
        className="global-nav"
        // Slide down from above on first mount
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
        aria-label="Primary navigation"
      >

      {/* ── Left — Brand wordmark ─────────────────────────────────────────── */}
      <div className="global-nav__brand" aria-label="Executive Ride">
        <span className="global-nav__wordmark">Executive</span>
        <span className="global-nav__wordmark-sub">Ride</span>
      </div>

      {/* ── Center — Navigation links ─────────────────────────────────────── */}
      <div className="global-nav__links" role="list">
        {navLinks.map((link) => (
          <motion.a
            key={link.id}
            role="listitem"
            className="global-nav__link"
            href="#"
            // Framer Motion smoothly interpolates the color on hover / active change
            animate={{
              color:
                link.id === indicatorOwnerId
                  ? 'rgba(255, 255, 255, 0.92)'
                  : 'rgba(255, 255, 255, 0.36)',
            }}
            transition={{ duration: 0.18 }}
            onHoverStart={() => setHoveredId(link.id)}
            onHoverEnd={() => setHoveredId(null)}
            onClick={(e) => {
              e.preventDefault();
              if (link.phase) onNavigate?.(link.phase);
            }}
            aria-current={link.id === activeId ? 'page' : undefined}
          >
            {link.label}

            {/*
              Glowing underline — a single <motion.span> that lives inside
              whichever link currently "owns" the indicator. Framer Motion's
              layoutId causes it to smoothly interpolate its position between
              links as indicatorOwnerId changes, creating the seamless slide.
            */}
            {link.id === indicatorOwnerId && (
              <motion.span
                layoutId="nav-active-underline"
                className="global-nav__underline"
                // Suppress the very-first mount pop-in; subsequent moves animate
                initial={false}
              />
            )}
          </motion.a>
        ))}
      </div>

      {/* ── Right — User profile avatar ───────────────────────────────────── */}
      <div className="global-nav__right">
        <motion.button
          className="global-nav__avatar-btn"
          whileHover={{
            scale: 1.07,
            borderColor: 'rgba(200, 191, 176, 0.45)',
            backgroundColor: 'rgba(255, 255, 255, 0.09)',
          }}
          whileTap={{ scale: 0.93 }}
          transition={{ type: 'spring', stiffness: 420, damping: 26 }}
          aria-label="User profile"
          type="button"
          onClick={(e) => {
            e.preventDefault();
            onNavigate?.('profile');
          }}
        >
          <span className="global-nav__avatar-initials">ER</span>
        </motion.button>
      </div>

      {/* ── Mobile hamburger button ───────────────────────────────────────── */}
      <motion.button
        className="global-nav__hamburger"
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.93 }}
        transition={{ type: 'spring', stiffness: 420, damping: 26 }}
        aria-label={isDrawerOpen ? "Close menu" : "Open menu"}
        type="button"
        onClick={() => setIsDrawerOpen(!isDrawerOpen)}
      >
        <motion.span
          animate={isDrawerOpen ? { rotate: 45, y: 3.25 } : { rotate: 0, y: 0 }}
          transition={{ duration: 0.2 }}
        />
        <motion.span
          animate={isDrawerOpen ? { rotate: -45, y: -3.25 } : { rotate: 0, y: 0 }}
          transition={{ duration: 0.2 }}
        />
      </motion.button>

    </motion.nav>

    {/* ── Mobile drawer and backdrop ───────────────────────────────────────── */}
    <AnimatePresence>
      {isDrawerOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="global-nav__drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => setIsDrawerOpen(false)}
          />

          {/* Drawer */}
          <motion.div
            key="mobile-drawer"
            className="global-nav__drawer"
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Navigation links */}
            {navLinks.map((link) => (
              <button
                key={link.id}
                className="global-nav__drawer-link"
                onClick={() => {
                  if (link.phase) onNavigate?.(link.phase);
                  setIsDrawerOpen(false);
                }}
              >
                {link.label}
              </button>
            ))}

            {/* Avatar button in drawer */}
            <motion.button
              className="global-nav__avatar-btn"
              style={{ marginTop: 'auto' }}
              whileHover={{
                scale: 1.07,
                borderColor: 'rgba(200, 191, 176, 0.45)',
                backgroundColor: 'rgba(255, 255, 255, 0.09)',
              }}
              whileTap={{ scale: 0.93 }}
              transition={{ type: 'spring', stiffness: 420, damping: 26 }}
              aria-label="User profile"
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onNavigate?.('profile');
                setIsDrawerOpen(false);
              }}
            >
              <span className="global-nav__avatar-initials">ER</span>
            </motion.button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
    </>
  );
}
