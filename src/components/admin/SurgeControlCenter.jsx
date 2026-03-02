// ═══════════════════════════════════════════════════════════════════════════
//  SurgeControlCenter.jsx — Phase 3 · Pricing Algorithm Dashboard
//
//  Controls:
//    • Base Fare slider          (₹50 – ₹500, step 10)
//    • Per Km Rate slider        (₹8  – ₹80,  step 1)
//    • Surge Multiplier slider   (1.0 – 5.0,  step 0.1)
//    • Peak Hours toggle         (CSS snap animation)
//    • Dynamic Pricing toggle    (CSS snap animation)
//
//  Aesthetics:
//    • Slider tracks glow with Matte-Platinum gradient as value rises
//    • Toggle switches have rigid snap + simulated shadow depth
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import './SurgeControlCenter.css';

// ─── Platinum gradient track glow helper ─────────────────────────────────
//  Returns an inline background string: filled portion is platinum-lit,
//  unfilled portion is the dark machined channel.
function trackGradient(value, min, max) {
  const pct = ((value - min) / (max - min)) * 100;
  return `linear-gradient(
    90deg,
    #c8bfb0 0%,
    #e8e0d4 ${pct * 0.55}%,
    #f5f0e8 ${pct}%,
    rgba(255,255,255,0.05) ${pct}%,
    rgba(255,255,255,0.02) 100%
  )`;
}

// ─── Surge colour accent for multiplier knob ─────────────────────────────
function surgeColor(v) {
  if (v <= 1.2) return 'rgba(200,191,176,0.92)';
  if (v <= 2.0) return 'rgba(255,194,100,0.92)';
  if (v <= 3.0) return 'rgba(255,140,60,0.92)';
  return 'rgba(255,72,40,0.92)';
}

// ─── PlatinumSlider — themed range input ─────────────────────────────────
function PlatinumSlider({ id, label, unit, value, min, max, step, onChange, isSurge }) {
  const displayVal = isSurge ? value.toFixed(1) : value;
  const color      = isSurge ? surgeColor(value) : 'rgba(200,191,176,0.92)';

  return (
    <div className="scc-slider-row">
      <div className="scc-slider-row__header">
        <label className="scc-slider-row__label" htmlFor={id}>{label}</label>
        <span className="scc-slider-row__value" style={{ color }}>
          {unit === '₹' ? `₹${displayVal}` : `${displayVal}${unit}`}
        </span>
      </div>

      {/* Outer track wrapper — carries the platinum fill as background */}
      <div
        className="scc-track-wrap"
        style={{ background: trackGradient(value, min, max) }}
        aria-hidden="true"
      >
        {/* Glow bloom layer — intensity proportional to value */}
        <div
          className="scc-track-glow"
          style={{
            width: `${((value - min) / (max - min)) * 100}%`,
            opacity: isSurge ? Math.min(0.85, (value - min) / (max - min) + 0.2) : 0.35,
          }}
        />
      </div>

      <input
        id={id}
        type="range"
        className={`scc-slider${isSurge ? ' scc-slider--surge' : ''}`}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(isSurge ? parseFloat(e.target.value) : parseInt(e.target.value, 10))}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-label={label}
      />

      {/* Tick markers */}
      <div className="scc-ticks" aria-hidden="true">
        {[0, 25, 50, 75, 100].map((p) => (
          <span
            key={p}
            className="scc-tick"
            style={{ left: `${p}%`, opacity: ((value - min) / (max - min)) * 100 >= p ? 0.55 : 0.15 }}
          />
        ))}
      </div>
    </div>
  );
}

// ─── SnapToggle — rigid CSS snap switch ───────────────────────────────────
function SnapToggle({ id, label, description, checked, onChange }) {
  return (
    <label className="scc-toggle-row" htmlFor={id}>
      <div className="scc-toggle-row__text">
        <span className="scc-toggle-row__label">{label}</span>
        <span className="scc-toggle-row__desc">{description}</span>
      </div>
      <div className={`scc-toggle${checked ? ' scc-toggle--on' : ''}`} aria-hidden="true">
        <div className="scc-toggle__track">
          <div className="scc-toggle__knob" />
        </div>
      </div>
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="scc-toggle__input"
        aria-label={label}
      />
    </label>
  );
}

// ─── Live fare estimate preview ───────────────────────────────────────────
function FarePreview({ baseFare, perKm, surge }) {
  const dist5  = Math.round((baseFare + perKm * 5)  * surge);
  const dist15 = Math.round((baseFare + perKm * 15) * surge);
  const dist30 = Math.round((baseFare + perKm * 30) * surge);

  return (
    <div className="scc-preview" role="region" aria-label="Live fare estimate">
      <span className="scc-preview__title">LIVE ESTIMATE</span>
      <div className="scc-preview__grid">
        {[['5 km',  dist5], ['15 km', dist15], ['30 km', dist30]].map(([dist, fare]) => (
          <div key={dist} className="scc-preview__cell">
            <span className="scc-preview__dist">{dist}</span>
            <span className="scc-preview__fare">₹{fare.toLocaleString('en-IN')}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────
export default function SurgeControlCenter() {
  const [baseFare,        setBaseFare]        = useState(80);
  const [perKm,           setPerKm]           = useState(18);
  const [surgeMultiplier, setSurgeMultiplier] = useState(1.2);
  const [peakHours,       setPeakHours]       = useState(true);
  const [dynamicPricing,  setDynamicPricing]  = useState(false);

  const handleApply = useCallback(() => {
    // In production: POST to pricing API
    console.info('[SURGE-CTRL] Apply —', { baseFare, perKm, surgeMultiplier, peakHours, dynamicPricing });
  }, [baseFare, perKm, surgeMultiplier, peakHours, dynamicPricing]);

  const handleReset = useCallback(() => {
    setBaseFare(80);
    setPerKm(18);
    setSurgeMultiplier(1.2);
    setPeakHours(true);
    setDynamicPricing(false);
  }, []);

  return (
    <section className="scc-panel" aria-label="Surge Control Center">

      {/* ── Panel header ─────────────────────────────────────────────── */}
      <header className="scc-header">
        <div className="scc-header__left">
          <span className="scc-header__icon" aria-hidden="true">⚡</span>
          <div>
            <h2 className="scc-header__title">SURGE CONTROL</h2>
            <p className="scc-header__sub">PRICING ALGORITHM · LIVE</p>
          </div>
        </div>
        {/* Active indicator */}
        <span className="scc-header__status" aria-label="Pricing engine active">
          <span className="scc-header__dot" aria-hidden="true" />
          ENGINE ACTIVE
        </span>
      </header>

      <div className="scc-body">

        {/* ── Sliders section ─────────────────────────────────────────── */}
        <div className="scc-section">
          <span className="scc-section__title">FARE PARAMETERS</span>

          <PlatinumSlider
            id="scc-base-fare"
            label="BASE FARE"
            unit="₹"
            value={baseFare}
            min={50}
            max={500}
            step={10}
            onChange={setBaseFare}
          />

          <PlatinumSlider
            id="scc-per-km"
            label="PER KM RATE"
            unit="₹"
            value={perKm}
            min={8}
            max={80}
            step={1}
            onChange={setPerKm}
          />

          <PlatinumSlider
            id="scc-surge"
            label="SURGE MULTIPLIER"
            unit="×"
            value={surgeMultiplier}
            min={1.0}
            max={5.0}
            step={0.1}
            onChange={setSurgeMultiplier}
            isSurge
          />
        </div>

        {/* ── Toggles section ─────────────────────────────────────────── */}
        <div className="scc-section">
          <span className="scc-section__title">ALGORITHM FLAGS</span>

          <SnapToggle
            id="scc-peak-hours"
            label="PEAK HOURS BOOST"
            description="Auto-elevate multiplier 07:00–10:00 & 17:30–21:00"
            checked={peakHours}
            onChange={setPeakHours}
          />

          <SnapToggle
            id="scc-dynamic"
            label="DYNAMIC PRICING"
            description="ML demand forecasting adjusts rates in real time"
            checked={dynamicPricing}
            onChange={setDynamicPricing}
          />
        </div>

        {/* ── Fare preview ─────────────────────────────────────────────── */}
        <FarePreview baseFare={baseFare} perKm={perKm} surge={surgeMultiplier} />

        {/* ── Action bar ───────────────────────────────────────────────── */}
        <div className="scc-actions">
          <motion.button
            type="button"
            className="scc-btn scc-btn--ghost"
            onClick={handleReset}
            aria-label="Reset to defaults"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
          >
            RESET
          </motion.button>
          <motion.button
            type="button"
            className="scc-btn scc-btn--primary"
            onClick={handleApply}
            aria-label="Apply pricing changes"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
          >
            APPLY CHANGES
          </motion.button>
        </div>
      </div>

    </section>
  );
}
