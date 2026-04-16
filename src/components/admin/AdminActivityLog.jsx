// ═══════════════════════════════════════════════════════════════════════════════
//  AdminActivityLog.jsx — High-density scrollable audit trail
//
//  Layout per row: [Timestamp] | [Admin ID] | [Action Tag] | [Entity]
//  Full JetBrains Mono · Subtle border-b border-white/5 between rows
// ═══════════════════════════════════════════════════════════════════════════════

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Loader, RefreshCw } from 'lucide-react';
import { getAuditLogs } from '../../api/adminApi';
import './AdminActivityLog.css';

const ACTION_LABELS = {
  login:    'Login',
  logout:   'Logout',
  suspend:  'Suspend',
  approve:  'Approve',
  reject:   'Reject',
  config:   'Config',
  override: 'Override',
  export:   'Export',
  cancel:   'Cancel',
  broadcast: 'Broadcast',
};

const ACTION_COLORS = {
  login:    'aal__action--login',
  logout:   'aal__action--logout',
  suspend:  'aal__action--suspend',
  approve:  'aal__action--approve',
  reject:   'aal__action--reject',
  config:   'aal__action--config',
  override: 'aal__action--override',
  export:   'aal__action--export',
  cancel:   'aal__action--cancel',
  broadcast: 'aal__action--broadcast',
};

const FILTER_OPTIONS = ['all', 'login', 'config', 'suspend', 'override', 'export', 'cancel', 'broadcast'];

function fmtTimestamp(iso) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const date = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  return `${time} · ${date}`;
}

function getAdminDisplay(log) {
  if (log.adminId && typeof log.adminId === 'object') {
    return log.adminId.name || log.adminId.email || 'Unknown';
  }
  return 'Admin';
}

function getActionLabel(action) {
  return ACTION_LABELS[action] || action?.charAt(0).toUpperCase() + action?.slice(1) || 'Action';
}

function getActionClass(action) {
  return ACTION_COLORS[action] || 'aal__action--default';
}

function getEntityDescription(log) {
  const details = log.details;
  if (!details) return '—';

  if (details.description) return details.description;
  if (details.type === 'surge_update') {
    return `Surge → ${details.multiplier?.toFixed(1)}× ${details.active ? '(active)' : '(inactive)'}`;
  }
  if (details.type === 'complaint_status_update') {
    return `Complaint ${details.ticketId}: ${details.previousStatus} → ${details.newStatus}`;
  }
  if (details.type === 'surge_delete') {
    return `Surge deleted (was ${details.previousMultiplier}×)`;
  }
  if (log.entityType === 'Driver' && log.action === 'approve') {
    return 'Driver application approved';
  }
  if (log.entityType === 'Driver' && log.action === 'reject') {
    return 'Driver application rejected';
  }
  if (log.entityType === 'Driver' && log.action === 'suspend') {
    return 'Driver account suspended';
  }

  return `${log.action} on ${log.entityType || 'unknown'}`;
}

export default function AdminActivityLog() {
  const [activeFilter, setActiveFilter] = useState('all');
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAuditLogs();
      setLogs(data.logs || []);
    } catch (err) {
      setError(err.message || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const filtered = useMemo(() => {
    if (activeFilter === 'all') return logs;
    return logs.filter(e => e.action === activeFilter);
  }, [logs, activeFilter]);

  const actionCounts = useMemo(() => {
    const counts = { all: logs.length };
    FILTER_OPTIONS.slice(1).forEach(action => {
      counts[action] = logs.filter(e => e.action === action).length;
    });
    return counts;
  }, [logs]);

  return (
    <section className="aal" role="region" aria-label="Admin activity log">
      {/* ── Header ─────────────────────────────────── */}
      <div className="aal__header">
        <div className="aal__header-left">
          <span className="aal__pip" aria-hidden="true" />
          <span className="aal__title">Activity Log</span>
        </div>
        <button
          className="aal__refresh-btn"
          onClick={fetchLogs}
          disabled={loading}
          aria-label="Refresh logs"
        >
          <RefreshCw size={14} className={loading ? 'aal__spinner' : ''} />
        </button>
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
            {f === 'all' ? 'All' : ACTION_LABELS[f] || f}
            <span className="aal__filter-count">{actionCounts[f] || 0}</span>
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
        {loading && logs.length === 0 && (
          <div className="aal__loading">
            <Loader size={20} className="aal__loading-spinner" />
            <span>Loading audit logs...</span>
          </div>
        )}

        {error && (
          <div className="aal__error">
            <span>{error}</span>
            <button onClick={fetchLogs} className="aal__retry-btn">Retry</button>
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="aal__empty">No entries match the current filter</div>
        )}

        {filtered.map((entry, idx) => (
          <div className="aal__row" key={entry._id || idx} role="listitem">
            <span className="aal__ts">{fmtTimestamp(entry.createdAt)}</span>
            <span className="aal__admin-id" title={entry.adminId?.email}>
              {getAdminDisplay(entry)}
            </span>
            <span className={`aal__action ${getActionClass(entry.action)}`}>
              {getActionLabel(entry.action)}
            </span>
            <span className="aal__entity" title={getEntityDescription(entry)}>
              {getEntityDescription(entry)}
            </span>
          </div>
        ))}
      </div>

      {/* ── Footer ─────────────────────────────── */}
      <div className="aal__footer">
        <span className="aal__footer-text">
          Showing {filtered.length} of {logs.length} entries
        </span>
      </div>
    </section>
  );
}
