// ═══════════════════════════════════════════════════════════════════════════════
//  AdminActivityLog.jsx — High-density scrollable audit trail
//
//  Layout per row: [Timestamp] | [Admin ID] | [Action Tag] | [Entity]
//  Full JetBrains Mono · Subtle border-b border-white/5 between rows
// ═══════════════════════════════════════════════════════════════════════════════

import React, { useState, useMemo } from 'react';
import './AdminActivityLog.css';

// ─── Mock activity log data ─────────────────────────────────────────────────
const ACTIVITY_LOG = [
  { id: 'log-001', timestamp: '2026-03-03T09:12:04', adminId: 'ADM-041', action: 'login',    entity: 'Session initiated via SSO' },
  { id: 'log-002', timestamp: '2026-03-03T09:14:22', adminId: 'ADM-041', action: 'config',   entity: 'Surge multiplier → 1.4× (Airport zone)' },
  { id: 'log-003', timestamp: '2026-03-03T09:18:55', adminId: 'ADM-017', action: 'suspend',  entity: 'Driver fl-028 — Ritesh Sinha' },
  { id: 'log-004', timestamp: '2026-03-03T09:21:11', adminId: 'ADM-041', action: 'override', entity: 'Fare cap override TRP-Α-001 → ₹2,800' },
  { id: 'log-005', timestamp: '2026-03-03T09:33:40', adminId: 'ADM-009', action: 'cancel',   entity: 'Trip TRP-Β-002 force-cancelled' },
  { id: 'log-006', timestamp: '2026-03-03T09:41:08', adminId: 'ADM-041', action: 'export',   entity: 'Revenue report (Feb 2026) exported' },
  { id: 'log-007', timestamp: '2026-03-03T09:48:33', adminId: 'ADM-017', action: 'config',   entity: 'Geofence radius → 8 km (Kalavad Rd)' },
  { id: 'log-008', timestamp: '2026-03-03T10:02:19', adminId: 'ADM-009', action: 'suspend',  entity: 'Driver fl-004 — Priyanka Patel' },
  { id: 'log-009', timestamp: '2026-03-03T10:11:45', adminId: 'ADM-041', action: 'override', entity: 'ETA recalc forced — TRP-Γ-003' },
  { id: 'log-010', timestamp: '2026-03-03T10:26:02', adminId: 'ADM-017', action: 'login',    entity: 'Session initiated via SSO' },
  { id: 'log-011', timestamp: '2026-03-03T10:34:58', adminId: 'ADM-041', action: 'config',   entity: 'Night-shift toggle enabled (22:00–05:00)' },
  { id: 'log-012', timestamp: '2026-03-03T10:42:17', adminId: 'ADM-009', action: 'cancel',   entity: 'Trip TRP-Δ-004 force-cancelled' },
  { id: 'log-013', timestamp: '2026-03-03T10:55:30', adminId: 'ADM-041', action: 'export',   entity: 'Fleet utilization report exported' },
  { id: 'log-014', timestamp: '2026-03-03T11:03:12', adminId: 'ADM-017', action: 'override', entity: 'Driver rating override fl-031 → 4.2★' },
  { id: 'log-015', timestamp: '2026-03-03T11:18:44', adminId: 'ADM-041', action: 'suspend',  entity: 'Driver fl-022 — Manish Kulkarni' },
  { id: 'log-016', timestamp: '2026-03-03T11:27:09', adminId: 'ADM-009', action: 'config',   entity: 'Peak pricing window → 08:00–10:30' },
  { id: 'log-017', timestamp: '2026-03-03T11:35:55', adminId: 'ADM-041', action: 'login',    entity: 'Session re-authenticated (token refresh)' },
  { id: 'log-018', timestamp: '2026-03-03T11:48:20', adminId: 'ADM-017', action: 'cancel',   entity: 'Trip TRP-Ε-005 force-cancelled (passenger no-show)' },
  { id: 'log-019', timestamp: '2026-03-03T12:02:33', adminId: 'ADM-041', action: 'override', entity: 'Commission rate override → 18% (fl-010)' },
  { id: 'log-020', timestamp: '2026-03-03T12:15:07', adminId: 'ADM-009', action: 'export',   entity: 'Driver compliance audit (Q1) exported' },
];

const ACTION_LABELS = {
  login:    'Login',
  suspend:  'Suspend',
  config:   'Config',
  override: 'Override',
  export:   'Export',
  cancel:   'Cancel',
};

const FILTER_OPTIONS = ['all', 'login', 'suspend', 'config', 'override', 'export', 'cancel'];

/** Format ISO timestamp to compact display: HH:MM:SS · DD MMM */
function fmtTimestamp(iso) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const date = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  return `${time} · ${date}`;
}


export default function AdminActivityLog() {
  const [activeFilter, setActiveFilter] = useState('all');

  const filtered = useMemo(() => {
    if (activeFilter === 'all') return ACTIVITY_LOG;
    return ACTIVITY_LOG.filter(e => e.action === activeFilter);
  }, [activeFilter]);

  return (
    <section className="aal" role="region" aria-label="Admin activity log">
      {/* ── Header ─────────────────────────────────── */}
      <div className="aal__header">
        <span className="aal__pip" aria-hidden="true" />
        <span className="aal__title">Activity Log</span>
        <span className="aal__count" aria-label={`${filtered.length} entries`}>
          {filtered.length}
        </span>
      </div>

      {/* ── Filter bar ─────────────────────────────── */}
      <div className="aal__filters" role="toolbar" aria-label="Filter by action type">
        {FILTER_OPTIONS.map(f => (
          <button
            key={f}
            className={`aal__filter-btn${activeFilter === f ? ' aal__filter-btn--active' : ''}`}
            aria-pressed={activeFilter === f}
            onClick={() => setActiveFilter(f)}
          >
            {f === 'all' ? 'All' : ACTION_LABELS[f]}
          </button>
        ))}
      </div>

      {/* ── Column headers ─────────────────────────── */}
      <div className="aal__col-headers" aria-hidden="true">
        <span className="aal__col-label">Timestamp</span>
        <span className="aal__col-label">Admin</span>
        <span className="aal__col-label">Action</span>
        <span className="aal__col-label">Entity</span>
      </div>

      {/* ── Scrollable rows ────────────────────────── */}
      <div className="aal__body" role="list" aria-label="Log entries">
        {filtered.length === 0 && (
          <div className="aal__empty">No entries match the current filter</div>
        )}

        {filtered.map(entry => (
          <div className="aal__row" key={entry.id} role="listitem">
            <span className="aal__ts">{fmtTimestamp(entry.timestamp)}</span>
            <span className="aal__admin-id">{entry.adminId}</span>
            <span className={`aal__action aal__action--${entry.action}`}>
              {ACTION_LABELS[entry.action]}
            </span>
            <span className="aal__entity" title={entry.entity}>{entry.entity}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
