// ═══════════════════════════════════════════════════════════════════════════
//  FleetAssetsLedger.jsx — Heavy dark-themed data table with bulk actions
//
//  Columns:  ☑ | Driver | Vehicle | License Plate | Status
//  Status badges:  Active (Champagne) · Expiring Soon (Muted Yellow) · Expired (Crimson)
//
//  When rows are checked, a metallic bulk-action toolbar slides down via
//  Framer Motion containing Bulk Suspend, Broadcast, and a mechanical
//  Export toggle switch.
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useCallback, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './FleetAssetsLedger.css';

const TOKEN_KEY = 'executive_token';
const API_BASE = import.meta.env.VITE_API_URL || '';
const MONO = { fontFamily: "'JetBrains Mono', monospace" };

function authHeaders() {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// ─── Status badge component ──────────────────────────────────────────────
const STATUS_CONFIG = {
  active:    { label: 'Active',        className: 'fal__badge--active'   },
  expiring:  { label: 'Expiring Soon', className: 'fal__badge--expiring' },
  expired:   { label: 'Expired',       className: 'fal__badge--expired'  },
};

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.active;
  return (
    <span className={`fal__badge ${cfg.className}`} aria-label={cfg.label}>
      {cfg.label}
    </span>
  );
}

// ─── Driver avatar (initials) ────────────────────────────────────────────
function DriverAvatar({ name }) {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('');
  return (
    <span className="fal__driver-avatar" aria-hidden="true">
      {initials}
    </span>
  );
}

// ─── Toolbar spring animation ────────────────────────────────────────────
const TOOLBAR_VARIANTS = {
  hidden: { height: 0, opacity: 0, y: -6 },
  visible: {
    height: 'auto',
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 380, damping: 28, mass: 0.9 },
  },
  exit: {
    height: 0,
    opacity: 0,
    y: -4,
    transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
  },
};

// ─── Main component ───────────────────────────────────────────────────────
export default function FleetAssetsLedger({ onRowClick }) {
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch fleet assets from API
  useEffect(() => {
    async function fetchAssets() {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/api/admin/fleet-assets`, {
          headers: authHeaders(),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          setAssets(json.assets || []);
        }
      } catch (err) {
        console.error('[FleetAssetsLedger] Fetch error:', err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchAssets();
  }, []);

  const allIds = useMemo(() => assets.map((a) => a.id), [assets]);
  const allSelected = selectedIds.size === assets.length && assets.length > 0;
  const someSelected = selectedIds.size > 0;

  // ── Toggle a single row ────────────────────────────────────────────────
  const toggleRow = useCallback((id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  // ── Toggle all ─────────────────────────────────────────────────────────
  const toggleAll = useCallback(() => {
    setSelectedIds((prev) =>
      prev.size === assets.length ? new Set() : new Set(allIds),
    );
  }, [allIds, assets.length]);

  // ── Bulk operations (purely visual — logs to console) ──────────────────
  const handleBulkSuspend = useCallback(() => {
    console.warn('[FLEET] Bulk suspend:', [...selectedIds]);
  }, [selectedIds]);

  const handleBroadcast = useCallback(() => {
    console.info('[FLEET] Broadcast to:', [...selectedIds]);
  }, [selectedIds]);

  const handleExport = useCallback(() => {
    console.info('[FLEET] Export ledger');
  }, []);

  return (
    <section className="fal" aria-label="Fleet assets ledger">

      {/* Header */}
      <div className="fal__header">
        <div className="fal__header-left">
          <span className="fal__eyebrow">FLEET · ASSETS</span>
          <h2 className="fal__title">Asset Ledger</h2>
        </div>
        <span className="fal__count" style={MONO}>{assets.length} assets</span>
      </div>

      {/* ── Bulk Action Toolbar (animated) ──────────────────────────────── */}
      <AnimatePresence>
        {someSelected && (
          <motion.div
            className="fal__bulk-bar"
            variants={TOOLBAR_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            aria-label="Bulk actions toolbar"
          >
            <span className="fal__bulk-selection">
              <strong>{selectedIds.size}</strong> selected
            </span>

            {/* Bulk Suspend */}
            <motion.button
              type="button"
              className="fal__bulk-btn fal__bulk-btn--suspend"
              onClick={handleBulkSuspend}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              aria-label={`Bulk suspend ${selectedIds.size} assets`}
            >
              ⊘ Bulk Suspend
            </motion.button>

            {/* Broadcast */}
            <motion.button
              type="button"
              className="fal__bulk-btn fal__bulk-btn--broadcast"
              onClick={handleBroadcast}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              aria-label={`Broadcast to ${selectedIds.size} drivers`}
            >
              ◉ Broadcast
            </motion.button>

            {/* Export — Mechanical switch */}
            <motion.button
              type="button"
              className="fal__export-switch"
              onClick={handleExport}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96, y: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 28 }}
              aria-label="Export fleet data"
            >
              <span className="fal__export-led" aria-hidden="true" />
              Export
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Data Table ──────────────────────────────────────────────────── */}
      <div className="fal__table-wrap">
        <table className="fal__table" role="grid">
          <colgroup>
            <col className="fal__col-check" />
            <col className="fal__col-driver" />
            <col className="fal__col-vehicle" />
            <col className="fal__col-plate" />
            <col className="fal__col-rating" />
            <col className="fal__col-status" />
          </colgroup>

          <thead className="fal__thead">
            <tr>
              <th className="fal__th fal__th--check" scope="col">
                <input
                  type="checkbox"
                  className="fal__checkbox fal__checkbox--header"
                  checked={allSelected}
                  onChange={toggleAll}
                  aria-label="Select all assets"
                  ref={(el) => {
                    if (el) el.indeterminate = someSelected && !allSelected;
                  }}
                />
              </th>
              <th className="fal__th" scope="col">Driver</th>
              <th className="fal__th" scope="col">Vehicle</th>
              <th className="fal__th" scope="col">License Plate</th>
              <th className="fal__th" scope="col">Rating</th>
              <th className="fal__th" scope="col">Status</th>
            </tr>
          </thead>

          <tbody>
            {assets.length === 0 && (
              <tr>
                <td colSpan={6} className="fal__empty">{loading ? 'Loading fleet assets…' : 'No fleet assets found'}</td>
              </tr>
            )}
            {assets.map((asset) => {
              const checked = selectedIds.has(asset.id);
              return (
                <tr
                  key={asset.id}
                  className={`fal__row${checked ? ' fal__row--selected' : ''}`}
                  onClick={() => {
                    toggleRow(asset.id);
                    if (onRowClick) onRowClick(asset);
                  }}
                  aria-selected={checked}
                >
                  <td className="fal__td fal__checkbox-cell">
                    <input
                      type="checkbox"
                      className="fal__checkbox"
                      checked={checked}
                      onChange={() => toggleRow(asset.id)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Select ${asset.driverName}`}
                    />
                  </td>
                  <td className="fal__td">
                    <div className="fal__driver-cell">
                      <DriverAvatar name={asset.driverName} />
                      <span className="fal__driver-name">{asset.driverName}</span>
                    </div>
                  </td>
                  <td className="fal__td">
                    <span className="fal__vehicle">{asset.vehicleModel}</span>
                  </td>
                  <td className="fal__td">
                    <span className="fal__plate">{asset.licensePlate}</span>
                  </td>
                  <td className="fal__td">
                    <span className="fal__rating" style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.78rem', color: 'rgba(200,191,176,0.85)' }}>
                      ★ {(asset.averageRating ?? 5.0).toFixed(1)}
                    </span>
                  </td>
                  <td className="fal__td">
                    <StatusBadge status={asset.assetStatus} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
