// ═══════════════════════════════════════════════════════════════════════════
//  LiveStatusPills.jsx — Reusable live-status badges for fleet data tables
//
//  Variants:  Active (Champagne glow) · Offline (Dimmed charcoal) · Suspended (#8B0000)
//  Each pill renders a pulsing indicator dot + uppercase monospace label.
//
//  Usage:
//    <LiveStatusPill status="active" />
//    <LiveStatusPill status="offline" compact />
//    <LiveStatusPill status="suspended" />
// ═══════════════════════════════════════════════════════════════════════════

import './LiveStatusPills.css';

// ─── Status config map ───────────────────────────────────────────────────
const STATUS_MAP = {
  active:    { label: 'Online',    className: 'lsp--active'    },
  online:    { label: 'Online',    className: 'lsp--active'    },
  idle:      { label: 'Online',    className: 'lsp--active'    },
  'on-trip': { label: 'On Trip',   className: 'lsp--active'    },
  offline:   { label: 'Offline',   className: 'lsp--offline'   },
  suspended: { label: 'Suspended', className: 'lsp--suspended' },
};

/**
 * LiveStatusPill — a single status badge.
 *
 * @param {{ status: string, compact?: boolean, label?: string }} props
 */
export default function LiveStatusPill({ status, compact = false, label }) {
  const cfg = STATUS_MAP[status] ?? STATUS_MAP.offline;
  const displayLabel = label ?? cfg.label;

  return (
    <span
      className={`lsp ${cfg.className}${compact ? ' lsp--compact' : ''}`}
      aria-label={displayLabel}
      role="status"
    >
      <span className="lsp__dot" aria-hidden="true" />
      {displayLabel}
    </span>
  );
}

/**
 * Convenience named exports for direct usage:
 *   <ActivePill />   <OfflinePill />   <SuspendedPill />
 */
export function ActivePill(props)    { return <LiveStatusPill status="active"    {...props} />; }
export function OfflinePill(props)   { return <LiveStatusPill status="offline"   {...props} />; }
export function SuspendedPill(props) { return <LiveStatusPill status="suspended" {...props} />; }
