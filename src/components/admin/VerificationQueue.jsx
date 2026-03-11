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
//  Props:
//    applications  {Array}   list of pending driver applications
//    onApprove     {(id)=>void}
//    onReject      {(id)=>void}
//    onReupload    {(id)=>void}
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './VerificationQueue.css';

// ─── Mock pending applications ───────────────────────────────────────────
const MOCK_APPLICATIONS = [
  { id: 'app-001', name: 'Rahul Verma',     vehicle: 'Toyota Innova Crysta', plate: 'GJ-03-XA-4410', submittedAt: '2 hours ago', dlImage: null, insuranceImage: null },
  { id: 'app-002', name: 'Deepa Chowdhury', vehicle: 'Hyundai Verna',        plate: 'GJ-01-MB-7822', submittedAt: '5 hours ago', dlImage: null, insuranceImage: null },
  { id: 'app-003', name: 'Firoz Shaikh',    vehicle: 'Skoda Superb',         plate: 'GJ-03-NX-1190', submittedAt: '8 hours ago', dlImage: null, insuranceImage: null },
  { id: 'app-004', name: 'Lata Bhonsle',    vehicle: 'Kia Seltos',           plate: 'GJ-05-PQ-3366', submittedAt: '1 day ago',   dlImage: null, insuranceImage: null },
  { id: 'app-005', name: 'Aman Tiwari',     vehicle: 'Maruti Suzuki Ciaz',   plate: 'GJ-03-RK-5544', submittedAt: '1 day ago',   dlImage: null, insuranceImage: null },
  { id: 'app-006', name: 'Priya Saxena',    vehicle: 'Honda City',           plate: 'GJ-03-TL-8877', submittedAt: '2 days ago',  dlImage: null, insuranceImage: null },
];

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

// ─── Main component ───────────────────────────────────────────────────────
export default function VerificationQueue({
  applications = MOCK_APPLICATIONS,
  onApprove,
  onReject,
  onReupload,
}) {
  const [selectedId, setSelectedId] = useState(null);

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
                <span className="vq__item-badge">Pending</span>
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

              {/* Document cards grid */}
              <div className="vq__docs">
                <DocumentPreviewer
                  document={selected.dlImage}
                  label="Driving License"
                  icon="🪪"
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
                  onClick={() => onApprove?.(selected.id)}
                  aria-label={`Approve ${selected.name}`}
                >
                  <span aria-hidden="true">✓</span>
                  Approve
                </motion.button>

                <motion.button
                  type="button"
                  className="vq__mech-btn vq__mech-btn--reject"
                  {...MECH_TAP}
                  onClick={() => onReject?.(selected.id)}
                  aria-label={`Reject ${selected.name}`}
                >
                  <span aria-hidden="true">✕</span>
                  Reject
                </motion.button>

                <motion.button
                  type="button"
                  className="vq__mech-btn vq__mech-btn--reupload"
                  {...MECH_TAP}
                  onClick={() => onReupload?.(selected.id)}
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
    </div>
  );
}
