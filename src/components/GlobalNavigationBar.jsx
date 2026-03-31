import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getUser } from '../utils/devAuth';
import { logout } from '../utils/logout';
import { getInitials } from '../utils/getInitials';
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
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!getUser());
  const [, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const sync = () => setIsAuthenticated(!!getUser());
    window.addEventListener('executive_auth_change', sync);
    return () => window.removeEventListener('executive_auth_change', sync);
  }, []);

  const navLinks = NAV_LINKS;
  const activeId = resolveActiveId(phase);
  // Underline follows the hovered link; falls back to the active link when idle
  const indicatorOwnerId = hoveredId ?? activeId;

  return (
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

      {/* ── Right — Auth & Profile ────────────────────────────────────────── */}
      <div className="global-nav__right">
        {!isAuthenticated ? (
          <motion.button
            className="global-nav__login-btn"
            whileHover={{
              scale: 1.05,
              borderColor: 'rgba(200, 191, 176, 0.45)',
              backgroundColor: 'rgba(255, 255, 255, 0.09)',
            }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            aria-label="Log in"
            type="button"
            onClick={() => setSearchParams({ auth: 'true' })}
          >
            Log In
          </motion.button>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <motion.button
              className="global-nav__logout-btn"
              whileHover={{
                scale: 1.07,
                borderColor: 'rgba(200, 191, 176, 0.45)',
                backgroundColor: 'rgba(255, 255, 255, 0.09)',
                color: '#ff6b6b'
              }}
              whileTap={{ scale: 0.93 }}
              transition={{ type: 'spring', stiffness: 420, damping: 26 }}
              aria-label="Log out"
              type="button"
              onClick={() => logout(navigate)}
              title="Log Out"
            >
              <LogOut size={14} />
            </motion.button>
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
              <span className="global-nav__avatar-initials">{getInitials(getUser()?.name)}</span>
            </motion.button>
          </div>
        )}
      </div>

    </motion.nav>
  );
}
