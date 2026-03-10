// ═══════════════════════════════════════════════════════════════════════════════
//  RiskFlagsPanel.jsx — Smoked-glass fraud detection dashboard
//
//  Cards: "Excessive Cancellations" (high-risk) · "Route Deviations" (high-risk)
//  Matte crimson (#4A0000 → #8B0000) severity aesthetic
// ═══════════════════════════════════════════════════════════════════════════════

import React, { useState, useCallback } from 'react';
import './RiskFlagsPanel.css';

// ─── Mock risk data ─────────────────────────────────────────────────────────
const RISK_DATA = {
  excessiveCancellations: {
    level:    'high',
    count:    14,
    unit:     'flagged drivers',
    trend:    '+38%',
    trendDir: 'up',
    // 14-day trend (cancellations per day)
    sparkline: [3, 2, 4, 5, 3, 6, 8, 7, 9, 11, 8, 12, 14, 13],
    flagged: [
      { id: 'fl-028', name: 'Ritesh Sinha',      stat: '12 cancels / 7 days' },
      { id: 'fl-004', name: 'Priyanka Patel',    stat: '9 cancels / 7 days' },
      { id: 'fl-022', name: 'Manish Kulkarni',   stat: '8 cancels / 7 days' },
      { id: 'fl-017', name: 'Tanvi Dixit',       stat: '7 cancels / 7 days' },
    ],
  },
  routeDeviations: {
    level:    'high',
    count:    7,
    unit:     'anomalies detected',
    trend:    '+22%',
    trendDir: 'up',
    sparkline: [1, 0, 2, 1, 3, 2, 4, 3, 5, 4, 6, 5, 7, 6],
    flagged: [
      { id: 'fl-020', name: 'Varun Bajaj',       stat: '4.2 km avg deviation' },
      { id: 'fl-010', name: 'Ananya Gupta',      stat: '3.8 km avg deviation' },
      { id: 'fl-015', name: 'Harshad Modi',      stat: '2.9 km avg deviation' },
    ],
  },
};

/** Build a simple SVG polyline path from an array of values */
function buildSparklinePath(data, width, height, padding = 2) {
  if (!data || data.length < 2) return '';
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const stepX = (width - padding * 2) / (data.length - 1);

  return data
    .map((v, i) => {
      const x = padding + i * stepX;
      const y = height - padding - ((v - min) / range) * (height - padding * 2);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

/** Build a closed path for the gradient fill area under the sparkline */
function buildSparklineArea(data, width, height, padding = 2) {
  const linePath = buildSparklinePath(data, width, height, padding);
  if (!linePath) return '';
  const lastX = (padding + (data.length - 1) * ((width - padding * 2) / (data.length - 1))).toFixed(1);
  return `${linePath} L${lastX},${height} L${padding},${height} Z`;
}


// ─── Icon components ────────────────────────────────────────────────────────
function CancelIcon() {
  return (
    <svg className="rfp__card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  );
}

function RouteIcon() {
  return (
    <svg className="rfp__card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 17l4-4 4 4 4-8 4 4" />
      <circle cx="3" cy="17" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="19" cy="13" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}


// ─── Risk Card sub-component ────────────────────────────────────────────────
function RiskCard({ title, icon, data }) {
  const sparkW = 200;
  const sparkH = 32;

  const lineColor   = data.level === 'high' ? '#8B0000' : 'rgba(255, 194, 100, 0.65)';
  const fillColorA  = data.level === 'high' ? 'rgba(139, 0, 0, 0.25)' : 'rgba(255, 194, 100, 0.12)';
  const fillColorB  = data.level === 'high' ? 'rgba(74, 0, 0, 0.05)'  : 'rgba(255, 194, 100, 0.02)';
  const gradientId  = `rfp-grad-${title.replace(/\s/g, '-')}`;

  return (
    <div className={`rfp__card rfp__card--${data.level}`} role="region" aria-label={title}>
      {/* Severity edge bar */}
      <div className="rfp__card-bar" aria-hidden="true" />

      {/* Card header */}
      <div className="rfp__card-header">
        {icon}
        <span className="rfp__card-title">{title}</span>
        <span className="rfp__card-risk-tag">{data.level}</span>
      </div>

      {/* Main metric */}
      <div className="rfp__metric">
        <span className="rfp__metric-value">{data.count}</span>
        <span className="rfp__metric-unit">{data.unit}</span>
      </div>

      {/* Trend indicator */}
      <div className="rfp__trend">
        <span className={`rfp__trend-arrow rfp__trend-arrow--${data.trendDir}`} aria-hidden="true">
          {data.trendDir === 'up' ? '▲' : '▼'}
        </span>
        <span className="rfp__trend-text">{data.trend} vs. prev 14 days</span>
      </div>

      {/* Sparkline */}
      <svg className="rfp__sparkline" viewBox={`0 0 ${sparkW} ${sparkH}`} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={fillColorA} />
            <stop offset="100%" stopColor={fillColorB} />
          </linearGradient>
        </defs>
        <path d={buildSparklineArea(data.sparkline, sparkW, sparkH)} fill={`url(#${gradientId})`} />
        <path d={buildSparklinePath(data.sparkline, sparkW, sparkH)} fill="none" stroke={lineColor} strokeWidth="1.5" />
      </svg>

      {/* Flagged entities */}
      <div className="rfp__flagged-list" role="list" aria-label={`Flagged entities for ${title}`}>
        {data.flagged.map(f => (
          <div className="rfp__flagged-item" key={f.id} role="listitem">
            <span className="rfp__flagged-dot" aria-hidden="true" />
            <span className="rfp__flagged-name">{f.name}</span>
            <span className="rfp__flagged-stat">{f.stat}</span>
          </div>
        ))}
      </div>
    </div>
  );
}


// ─── Main panel ─────────────────────────────────────────────────────────────
export default function RiskFlagsPanel() {
  const [lastScan, setLastScan] = useState('12:15 IST · 03 Mar 2026');

  const handleRescan = useCallback(() => {
    const now = new Date();
    const time = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' });
    const date = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
    setLastScan(`${time} IST · ${date}`);
  }, []);

  // Determine overall severity from card data
  const hasHighRisk = Object.values(RISK_DATA).some(d => d.level === 'high');

  return (
    <section className="rfp" role="region" aria-label="Risk flags panel">
      {/* ── Header ─────────────────────────────────── */}
      <div className="rfp__header">
        <span className="rfp__alert-pip" aria-hidden="true" />
        <span className="rfp__title">Risk Flags</span>
        <span className={`rfp__severity rfp__severity--${hasHighRisk ? 'critical' : 'elevated'}`}>
          {hasHighRisk ? 'Critical' : 'Elevated'}
        </span>
      </div>

      {/* ── Risk cards grid ────────────────────────── */}
      <div className="rfp__cards">
        <RiskCard
          title="Excessive Cancellations"
          icon={<CancelIcon />}
          data={RISK_DATA.excessiveCancellations}
        />
        <RiskCard
          title="Route Deviations"
          icon={<RouteIcon />}
          data={RISK_DATA.routeDeviations}
        />
      </div>

      {/* ── Footer ─────────────────────────────────── */}
      <div className="rfp__footer">
        <span className="rfp__last-scan">Last scan: {lastScan}</span>
        <button className="rfp__rescan-btn" onClick={handleRescan}>
          Re-scan
        </button>
      </div>
    </section>
  );
}
