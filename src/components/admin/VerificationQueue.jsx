// ═══════════════════════════════════════════════════════════════════════════
//  VerificationQueue.jsx — Split-pane driver verification interface
//
//  Layout:
//    ┌─────────────────────┬──────────────────────────────────────────────┐
//    │  Pending Applicants │  DocumentPreviewer                          │
//    │  (scrollable list)  │   ┌────────────┐  ┌────────────┐           │
//    │                     │   │ DL Preview  │  │ Insurance  │           │
//    │  ▸ Name / Vehicle   │   │ (metallic)  │  │ (metallic) │           │
//    │  ▸ Name / Vehicle   │   └────────────┘  └────────────┘           │
//    │  ▸ Name / Vehicle   │   ┌──────────────────────────────┐         │
//    │                     │   │ Approve │ Reject │ Re-upload  │         │
//    │                     │   └──────────────────────────────┘         │
//    └─────────────────────┴──────────────────────────────────────────────┘
//
//  Fetches pending driver applications from /api/admin/drivers/pending
//  and allows admins to approve/reject/reupload via dedicated endpoints
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './VerificationQueue.css';

const TOKEN_KEY = 'executive_token';

// ─── Auth headers helper ─────────────────────────────────────────────────
function authHeaders() {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// ─── Format relative time ────────────────────────────────────────────────
function formatRelativeTime(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ─── Map API driver to component format ──────────────────────────────────
function mapDriverToApplication(driver) {
  const vehicle = driver.driver_profile?.vehicle || {};
  const documents = driver.driver_profile?.documents || {};
  const status = driver.driver_profile?.account_status || 'pending';

  return {
    id: driver._id,
    name: driver.name,
    email: driver.email,
    phone: driver.phone || '',
    vehicle: vehicle.make && vehicle.model ? `${vehicle.make} ${vehicle.model}` : vehicle.model || 'Vehicle Pending',
    plate: vehicle.license_plate || 'Plate Pending',
    tier: vehicle.tier || 'Economy',
    status,
    submittedAt: formatRelativeTime(driver.createdAt),
    licenseImage: documents.license || null,
    registrationImage: documents.registration || null,
    insuranceImage: documents.insurance || null,
  };
}

// ─── Tap spring physics for mechanical buttons ──────────────────────────
const MECH_TAP = {
  whileHover: { scale: 1.015, y: -1 },
  whileTap:   { scale: 0.965, y: 2 },
  transition: { type: 'spring', stiffness: 600, damping: 22, mass: 0.6 },
};

const LIST_SPRING = {
  type: 'spring',
  stiffness: 420,
  damping: 26,
};

// ─── DocumentPreviewer ──────────────────────────────────────────────────
function DocumentPreviewer({ document, label, icon }) {
  const [zoom, setZoom] = useState(100);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  const handleZoomIn = useCallback(() => {
    setZoom((z) => Math.min(z + 25, 300));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((z) => Math.max(z - 25, 50));
  }, []);

  const handleReset = useCallback(() => {
    setZoom(100);
    setPanOffset({ x: 0, y: 0 });
  }, []);

  const handlePointerDown = useCallback((e) => {
    if (zoom <= 100) return;
    setIsPanning(true);
    setPanStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
    e.currentTarget.setPointerCapture(e.pointerId);
  }, [zoom, panOffset]);

  const handlePointerMove = useCallback((e) => {
    if (!isPanning) return;
    setPanOffset({
      x: e.clientX - panStart.x,
      y: e.clientY - panStart.y,
    });
  }, [isPanning, panStart]);

  const handlePointerUp = useCallback(() => {
    setIsPanning(false);
  }, []);

  return (
    <div className="vq__doc-card">
      <div className="vq__doc-label">
        <span className="vq__doc-label-icon" aria-hidden="true">{icon}</span>
        {label}
      </div>

      <div
        className="vq__doc-preview"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {document ? (
          <img
            className="vq__doc-image"
            src={document}
            alt={label}
            style={{
              transform: `scale(${zoom / 100}) translate(${panOffset.x / (zoom / 100)}px, ${panOffset.y / (zoom / 100)}px)`,
            }}
            draggable={false}
          />
        ) : (
          <div className="vq__doc-placeholder">
            <span className="vq__doc-placeholder-icon" aria-hidden="true">🪪</span>
            <span className="vq__doc-placeholder-text">Document Pending</span>
          </div>
        )}
      </div>

      {/* Zoom / Pan controls */}
      <div className="vq__doc-controls">
        <button
          type="button"
          className="vq__doc-ctrl-btn"
          onClick={handleZoomOut}
          aria-label="Zoom out"
          disabled={zoom <= 50}
        >
          −
        </button>
        <span className="vq__zoom-label">{zoom}%</span>
        <button
          type="button"
          className="vq__doc-ctrl-btn"
          onClick={handleZoomIn}
          aria-label="Zoom in"
          disabled={zoom >= 300}
        >
          +
        </button>
        <button
          type="button"
          className="vq__doc-ctrl-btn"
          onClick={handleReset}
          aria-label="Reset zoom and pan"
        >
          ⟲
        </button>
      </div>
    </div>
  );
}

// ─── Rejection Modal ────────────────────────────────────────────────────
function RejectModal({ driver, onConfirm, onCancel, loading }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    if (!reason.trim()) {
      setError('Rejection reason is required');
      return;
    }
    setError('');
    onConfirm(reason.trim());
  };

  return (
    <motion.div
      className="vq__modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onCancel}
    >
      <motion.div
        className="vq__modal"
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 10 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="vq__modal-header">
          <div className="vq__modal-badge vq__modal-badge--reject">
            REJECT APPLICATION
          </div>
          <h3 className="vq__modal-title">Confirm Rejection</h3>
          <p className="vq__modal-subtitle">
            Rejecting {driver.name}'s driver application
          </p>
        </div>

        <div className="vq__modal-body">
          <label className="vq__modal-label">
            Rejection Reason <span>*</span>
          </label>
          <textarea
            className={`vq__modal-textarea ${error ? 'vq__modal-textarea--error' : ''}`}
            placeholder="Please provide a clear reason for rejection..."
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError('');
            }}
            disabled={loading}
          />
          {error && <p className="vq__modal-error">{error}</p>}
          <p className="vq__modal-hint">
            This reason will be included in the email sent to the driver.
          </p>
        </div>

        <div className="vq__modal-footer">
          <button
            type="button"
            className="vq__modal-btn vq__modal-btn--cancel"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="vq__modal-btn vq__modal-btn--reject"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? 'Rejecting...' : 'Reject Application'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Reupload Modal ─────────────────────────────────────────────────────
function ReuploadModal({ driver, onConfirm, onCancel, loading }) {
  const [reason, setReason] = useState('');

  const handleSubmit = () => {
    onConfirm(reason.trim());
  };

  return (
    <motion.div
      className="vq__modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onCancel}
    >
      <motion.div
        className="vq__modal"
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 10 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="vq__modal-header">
          <div className="vq__modal-badge vq__modal-badge--reupload">
            REQUEST REUPLOAD
          </div>
          <h3 className="vq__modal-title">Request Documents</h3>
          <p className="vq__modal-subtitle">
            Requesting document reupload from {driver.name}
          </p>
        </div>

        <div className="vq__modal-body">
          <label className="vq__modal-label">
            Reason (Optional)
          </label>
          <textarea
            className="vq__modal-textarea"
            placeholder="Specify which documents need attention and why..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={loading}
          />
          <p className="vq__modal-hint">
            The driver will receive an email with a secure link to upload new documents.
            If you provide a reason, it will be shown to the driver.
          </p>
        </div>

        <div className="vq__modal-footer">
          <button
            type="button"
            className="vq__modal-btn vq__modal-btn--cancel"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="vq__modal-btn vq__modal-btn--reupload"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? 'Sending...' : 'Send Request'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────
export default function VerificationQueue({ onCountChange }) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  // Modal states
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showReuploadModal, setShowReuploadModal] = useState(false);
  const [modalDriver, setModalDriver] = useState(null);

  // ── Fetch pending drivers on mount ─────────────────────────────────────
  const fetchPendingDrivers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/drivers/pending', {
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to fetch pending drivers');
      const mapped = json.drivers.map(mapDriverToApplication);
      setApplications(mapped);
      onCountChange?.(mapped.length);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [onCountChange]);

  useEffect(() => {
    fetchPendingDrivers();
  }, [fetchPendingDrivers]);

  // ── Approve driver ─────────────────────────────────────────────────────
  const handleApprove = useCallback(async (driverId) => {
    setActionLoading(driverId);
    try {
      const res = await fetch(`/api/admin/drivers/${driverId}/approve`, {
        method: 'PATCH',
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to approve driver');

      // Remove from list on success
      setApplications((prev) => {
        const updated = prev.filter((app) => app.id !== driverId);
        onCountChange?.(updated.length);
        return updated;
      });
      setSelectedId(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  }, [onCountChange]);

  // ── Reject driver (with reason) ────────────────────────────────────────
  const handleReject = useCallback(async (reason) => {
    if (!modalDriver) return;
    setActionLoading(modalDriver.id);
    try {
      const res = await fetch(`/api/admin/drivers/${modalDriver.id}/reject`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ reason }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to reject driver');

      // Remove from list on success
      setApplications((prev) => {
        const updated = prev.filter((app) => app.id !== modalDriver.id);
        onCountChange?.(updated.length);
        return updated;
      });
      setSelectedId(null);
      setShowRejectModal(false);
      setModalDriver(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  }, [modalDriver, onCountChange]);

  // ── Request reupload ───────────────────────────────────────────────────
  const handleReupload = useCallback(async (reason) => {
    if (!modalDriver) return;
    setActionLoading(modalDriver.id);
    try {
      const res = await fetch(`/api/admin/drivers/${modalDriver.id}/reupload`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ reason }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to request reupload');

      // Update status in list (keep in list but show different badge)
      setApplications((prev) => {
        const updated = prev.map((app) =>
          app.id === modalDriver.id ? { ...app, status: 'reupload_required' } : app
        );
        return updated;
      });
      setShowReuploadModal(false);
      setModalDriver(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  }, [modalDriver]);

  // ── Open modals ────────────────────────────────────────────────────────
  const openRejectModal = useCallback((driver) => {
    setModalDriver(driver);
    setShowRejectModal(true);
  }, []);

  const openReuploadModal = useCallback((driver) => {
    setModalDriver(driver);
    setShowReuploadModal(true);
  }, []);

  const closeModals = useCallback(() => {
    setShowRejectModal(false);
    setShowReuploadModal(false);
    setModalDriver(null);
  }, []);

  const selected = applications.find((a) => a.id === selectedId) ?? null;

  const handleSelect = useCallback((app) => {
    setSelectedId((prev) => (prev === app.id ? null : app.id));
  }, []);

  const initials = (name) =>
    name
      .split(' ')
      .slice(0, 2)
      .map((w) => w[0])
      .join('');

  // ── Loading state ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="vq vq--loading" role="region" aria-label="Driver verification queue">
        <div className="vq__loading-spinner" />
        <span className="vq__loading-text">Loading pending applications...</span>
      </div>
    );
  }

  // ── Error state ────────────────────────────────────────────────────────
  if (error && applications.length === 0) {
    return (
      <div className="vq vq--error" role="region" aria-label="Driver verification queue">
        <span className="vq__error-icon" aria-hidden="true">⚠</span>
        <span className="vq__error-text">{error}</span>
        <button
          type="button"
          className="vq__retry-btn"
          onClick={fetchPendingDrivers}
        >
          Retry
        </button>
      </div>
    );
  }

  // ── Empty state ────────────────────────────────────────────────────────
  if (applications.length === 0) {
    return (
      <div className="vq vq--empty-state" role="region" aria-label="Driver verification queue">
        <span className="vq__empty-icon" aria-hidden="true">✓</span>
        <span className="vq__empty-title">All Caught Up</span>
        <span className="vq__empty-desc">No pending driver applications to review</span>
      </div>
    );
  }

  return (
    <div className="vq" role="region" aria-label="Driver verification queue">

      {/* ── Left pane: Pending Applications ─────────────────────────────── */}
      <div className="vq__left">
        <div className="vq__left-header">
          <span className="vq__left-title">Pending Applications</span>
          <span className="vq__left-count">{applications.length}</span>
        </div>

        <ul className="vq__list" role="list">
          {applications.map((app) => {
            const isSelected = app.id === selectedId;
            const badgeClass = app.status === 'reupload_required'
              ? 'vq__item-badge vq__item-badge--reupload'
              : 'vq__item-badge';
            const badgeText = app.status === 'reupload_required' ? 'Reupload' : 'Pending';

            return (
              <motion.li
                key={app.id}
                className={`vq__item${isSelected ? ' vq__item--selected' : ''}`}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`${app.name} — ${app.vehicle} — submitted ${app.submittedAt}`}
                onClick={() => handleSelect(app)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelect(app);
                  }
                }}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                transition={LIST_SPRING}
              >
                <div className="vq__item-avatar">{initials(app.name)}</div>
                <div className="vq__item-info">
                  <span className="vq__item-name">{app.name}</span>
                  <span className="vq__item-meta">{app.vehicle} · {app.plate}</span>
                  <span className="vq__item-meta">{app.submittedAt}</span>
                </div>
                <span className={badgeClass}>{badgeText}</span>
              </motion.li>
            );
          })}
        </ul>
      </div>

      {/* ── Right pane: Document Previewer + Action Bar ──────────────────── */}
      <div className="vq__right">
        <AnimatePresence mode="wait">
          {selected ? (
            <motion.div
              key={selected.id}
              style={{ display: 'flex', flexDirection: 'column', flex: 1 }}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30, mass: 0.8 }}
            >
              {/* Preview header */}
              <div className="vq__preview-header">
                <div>
                  <div className="vq__preview-title">{selected.name}</div>
                  <div className="vq__preview-subtitle">
                    {selected.vehicle} · {selected.plate} · Submitted {selected.submittedAt}
                  </div>
                </div>
              </div>

              {/* Error banner */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{
                    margin: '12px 24px 0',
                    padding: '10px 16px',
                    borderRadius: '6px',
                    background: 'rgba(180, 60, 60, 0.10)',
                    border: '1px solid rgba(180, 60, 60, 0.25)',
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '10px',
                    color: 'rgba(231, 76, 60, 0.85)',
                  }}
                >
                  {error}
                </motion.div>
              )}

              {/* Document cards grid */}
              <div className="vq__docs">
                <DocumentPreviewer
                  document={selected.licenseImage}
                  label="Driving License"
                  icon="🪪"
                />
                <DocumentPreviewer
                  document={selected.registrationImage}
                  label="Vehicle Registration"
                  icon="📄"
                />
                <DocumentPreviewer
                  document={selected.insuranceImage}
                  label="Vehicle Insurance"
                  icon="🛡️"
                />
              </div>

              {/* ── Mechanical Action Bar ─────────────────────────────────── */}
              <div className="vq__action-bar">
                <motion.button
                  type="button"
                  className="vq__mech-btn vq__mech-btn--approve"
                  {...MECH_TAP}
                  onClick={() => handleApprove(selected.id)}
                  disabled={actionLoading === selected.id}
                  aria-label={`Approve ${selected.name}`}
                >
                  <span aria-hidden="true">{actionLoading === selected.id ? '...' : '✓'}</span>
                  {actionLoading === selected.id ? 'Approving...' : 'Approve'}
                </motion.button>

                <motion.button
                  type="button"
                  className="vq__mech-btn vq__mech-btn--reject"
                  {...MECH_TAP}
                  onClick={() => openRejectModal(selected)}
                  disabled={actionLoading === selected.id}
                  aria-label={`Reject ${selected.name}`}
                >
                  <span aria-hidden="true">✕</span>
                  Reject
                </motion.button>

                <motion.button
                  type="button"
                  className="vq__mech-btn vq__mech-btn--reupload"
                  {...MECH_TAP}
                  onClick={() => openReuploadModal(selected)}
                  disabled={actionLoading === selected.id}
                  aria-label={`Request re-upload from ${selected.name}`}
                >
                  <span aria-hidden="true">↻</span>
                  Request Re-upload
                </motion.button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              className="vq__empty-right"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <span className="vq__empty-icon" aria-hidden="true">📋</span>
              <span className="vq__empty-text">
                Select a pending application from the queue to review their documents
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Modals ─────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {showRejectModal && modalDriver && (
          <RejectModal
            driver={modalDriver}
            onConfirm={handleReject}
            onCancel={closeModals}
            loading={actionLoading === modalDriver.id}
          />
        )}
        {showReuploadModal && modalDriver && (
          <ReuploadModal
            driver={modalDriver}
            onConfirm={handleReupload}
            onCancel={closeModals}
            loading={actionLoading === modalDriver.id}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
