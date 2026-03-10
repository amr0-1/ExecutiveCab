// ═══════════════════════════════════════════════════════════════════════════
//  RequirePermission.jsx — Visual RBAC Wrapper
//
//  A purely visual gate component. If `requiredRole` !== `currentMockRole`,
//  renders a locked "Access Denied" machined-metal placeholder with an
//  engraved padlock icon. When roles match, children render normally.
//
//  Props:
//    requiredRole    — string  (e.g. 'superadmin', 'dispatcher', 'analyst')
//    currentMockRole — string  (the role being simulated)
//    children        — ReactNode (gated content)
//    label           — string  (optional: describes the locked section)
// ═══════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import './RequirePermission.css';

// ─── Padlock SVG (engraved style) ────────────────────────────────────────
function PadlockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      <circle cx="12" cy="16.5" r="1.5" />
    </svg>
  );
}

// ─── Main export ─────────────────────────────────────────────────────────
export default function RequirePermission({
  requiredRole,
  currentMockRole,
  children,
  label,
}) {
  const hasAccess = requiredRole === currentMockRole;

  if (hasAccess) return <>{children}</>;

  return (
    <div className="rbac-gate" role="alert" aria-live="polite">
      <motion.div
        className="rbac-locked"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Padlock inside metallic ring */}
        <motion.div
          className="rbac-locked__icon-ring"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <PadlockIcon />
        </motion.div>

        {/* Metallic divider */}
        <span className="rbac-locked__rule" aria-hidden="true" />

        {/* Title */}
        <motion.span
          className="rbac-locked__title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25, duration: 0.4 }}
        >
          Access Denied
        </motion.span>

        {/* Detail */}
        <motion.span
          className="rbac-locked__detail"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35, duration: 0.4 }}
        >
          {label
            ? `${label} requires ${requiredRole} clearance.`
            : `This section requires ${requiredRole} clearance.`}
          {' '}Current role: {currentMockRole}.
        </motion.span>
      </motion.div>
    </div>
  );
}
