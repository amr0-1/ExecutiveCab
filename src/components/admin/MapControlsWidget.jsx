// ═══════════════════════════════════════════════════════════════════════════
//  MapControlsWidget.jsx — God-Eye Map Layer Controls
//
//  Floating bottom-right widget with heavy tactile toggle switches
//  (Framer Motion snap physics) controlling three map overlays:
//    • Live Vehicles (3D)
//    • Demand Heatmap
//    • Glowing Routes
//
//  UI-only — does NOT contain MapLibre logic.
//  Consumers read toggle state via `onChange({ vehicles, heatmap, routes })`.
//
//  Aesthetic: Machined metal housing · Rigid snap toggles · Platinum glow
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import './MapControlsWidget.css';

// ─── Toggle definitions ──────────────────────────────────────────────────
const LAYERS = [
  { key: 'vehicles', label: 'LIVE VEHICLES (3D)', icon: '🚗', desc: '3-D sedan markers on active trips' },
  { key: 'heatmap',  label: 'DEMAND HEATMAP',     icon: '🔥', desc: 'Real-time ride-request density' },
  { key: 'routes',   label: 'GLOWING ROUTES',     icon: '✨', desc: 'Champagne-lit route threads' },
];

// ─── Spring config — heavy metallic snap ──────────────────────────────────
const KNOB_SPRING = {
  type: 'spring',
  stiffness: 700,
  damping: 28,
  mass: 1.4,
  restDelta: 0.001,
};

// ─── TactileToggle — single Framer Motion snap switch ─────────────────────
function TactileToggle({ id, label, desc, icon, checked, onToggle }) {
  return (
    <label className="mcw-toggle-row" htmlFor={id}>
      <div className="mcw-toggle-row__meta">
        <span className="mcw-toggle-row__icon" aria-hidden="true">{icon}</span>
        <div className="mcw-toggle-row__text">
          <span className="mcw-toggle-row__label">{label}</span>
          <span className="mcw-toggle-row__desc">{desc}</span>
        </div>
      </div>

      {/* Toggle housing */}
      <div
        className={`mcw-toggle${checked ? ' mcw-toggle--on' : ''}`}
        aria-hidden="true"
      >
        <div className="mcw-toggle__track">
          {/* LED glow strip inside track */}
          <motion.div
            className="mcw-toggle__glow"
            animate={{ opacity: checked ? 1 : 0 }}
            transition={{ duration: 0 }}
          />

          {/* Framer Motion knob with heavy snap spring */}
          <motion.div
            className="mcw-toggle__knob"
            animate={{ x: checked ? 20 : 0 }}
            transition={KNOB_SPRING}
          />
        </div>
      </div>

      {/* Real checkbox (hidden) */}
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={() => onToggle(!checked)}
        className="mcw-toggle__input"
        aria-label={label}
      />
    </label>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
export default function MapControlsWidget({ onChange }) {
  const [layers, setLayers] = useState({
    vehicles: true,
    heatmap:  false,
    routes:   true,
  });

  const toggle = useCallback((key, value) => {
    setLayers((prev) => {
      const next = { ...prev, [key]: value };
      onChange?.(next);
      return next;
    });
  }, [onChange]);

  return (
    <motion.aside
      className="mcw-widget"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.15 }}
      aria-label="Map layer controls"
    >
      {/* ── Header ─────────────────────────────────────── */}
      <header className="mcw-header">
        <span className="mcw-header__icon" aria-hidden="true">🗺️</span>
        <span className="mcw-header__title">MAP LAYERS</span>
        <span className="mcw-header__count" aria-label="Active layer count">
          {Object.values(layers).filter(Boolean).length} / {LAYERS.length}
        </span>
      </header>

      {/* ── Toggles ────────────────────────────────────── */}
      <div className="mcw-body">
        {LAYERS.map((l) => (
          <TactileToggle
            key={l.key}
            id={`mcw-${l.key}`}
            label={l.label}
            desc={l.desc}
            icon={l.icon}
            checked={layers[l.key]}
            onToggle={(v) => toggle(l.key, v)}
          />
        ))}
      </div>
    </motion.aside>
  );
}
