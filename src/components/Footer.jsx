import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import './Footer.css';

const SPRING = { type: 'spring', stiffness: 400, damping: 28 };

const FOOTER_LINKS = [
  { label: 'About',   action: 'about',   type: 'scroll' },
  { label: 'Support', action: 'support', type: 'page',   path: '/support' },
  { label: 'Privacy', action: 'privacy', type: 'page',   path: '/privacy' },
  { label: 'Terms',   action: 'terms',   type: 'page',   path: '/terms'   },
];

export default function Footer({ onNavigate, onDriverSignup }) {
  const navigate = useNavigate();

  function handleLinkClick(link) {
    if (link.type === 'scroll') {
      // If we're on the home page, scroll to the section
      const section = document.getElementById(link.action);
      if (section) {
        section.scrollIntoView({ behavior: 'smooth' });
      } else {
        // If not on home page, navigate home first then scroll
        navigate('/');
      }
    } else if (link.type === 'page') {
      navigate(link.path);
      // Scroll to top of the new page
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    onNavigate?.(link.action);
  }

  function handleDriverCTA() {
    if (onDriverSignup) {
      onDriverSignup();
    } else {
      // If no handler provided (e.g. on standalone pages), navigate home
      navigate('/');
    }
  }

  return (
    <motion.footer
      className="site-footer"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
    >
      {/* ── Brand ─────────────────────────────────────────────────────────── */}
      <div className="site-footer__brand">
        <span className="site-footer__wordmark">Executive</span>
        <span className="site-footer__wordmark-sub">Ride</span>
      </div>

      {/* ── Quick links ───────────────────────────────────────────────────── */}
      <div className="site-footer__links">
        {FOOTER_LINKS.map((link) => (
          <motion.button
            key={link.action}
            className="site-footer__link"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.96 }}
            transition={SPRING}
            onClick={() => handleLinkClick(link)}
          >
            {link.label}
          </motion.button>
        ))}
      </div>

      {/* ── Driver CTA banner ─────────────────────────────────────────────── */}
      <motion.div
        className="site-footer__cta"
        whileHover={{ borderColor: 'rgba(247, 231, 206, 0.25)' }}
        transition={{ duration: 0.3 }}
        onClick={handleDriverCTA}
        style={{ cursor: 'pointer' }}
      >
        <div className="site-footer__cta-label">Drive with us</div>
        <p className="site-footer__cta-heading">Become an Executive Driver</p>
        <div className="site-footer__cta-sub">
          Earn on your terms with premium clientele
        </div>
      </motion.div>

      {/* ── Divider & copyright ────────────────────────────────────────────── */}
      <div className="site-footer__divider" />
      <div className="site-footer__copy">© 2026 Executive Ride</div>
    </motion.footer>
  );
}
