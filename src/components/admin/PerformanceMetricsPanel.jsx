import { useState, useMemo } from 'react';
import './PerformanceMetricsPanel.css';

/* ── Constants ── */
const THRESHOLD = 4.6;

/* ── Mock: 30-day rating history per driver ── */
const DRIVERS = [
  {
    id: 'DRV-001',
    name: 'Rajesh Mehta',
    ratings: [4.8,4.7,4.9,4.6,4.5,4.3,4.2,4.4,4.5,4.3,4.1,4.0,4.2,4.3,4.5,4.4,4.3,4.1,4.0,3.9,4.0,4.2,4.1,4.0,3.8,3.9,4.0,4.1,4.2,4.1],
    totalTrips: 342,
    complaints: 8,
  },
  {
    id: 'DRV-002',
    name: 'Suresh Yadav',
    ratings: [4.7,4.8,4.7,4.8,4.9,4.8,4.7,4.8,4.9,4.8,4.7,4.8,4.7,4.6,4.7,4.8,4.9,4.8,4.7,4.8,4.9,4.8,4.7,4.8,4.7,4.8,4.9,4.8,4.7,4.8],
    totalTrips: 510,
    complaints: 2,
  },
  {
    id: 'DRV-003',
    name: 'Anil Kumar',
    ratings: [4.5,4.4,4.3,4.2,4.1,4.0,3.9,3.8,3.7,3.8,3.9,4.0,3.9,3.8,3.7,3.6,3.5,3.6,3.7,3.8,3.7,3.6,3.5,3.4,3.5,3.6,3.5,3.4,3.3,3.2],
    totalTrips: 198,
    complaints: 14,
  },
];

/* ── Sparkline geometry helpers ── */
const SVG_W = 600;
const SVG_H = 140;
const PAD_L = 34;
const PAD_R = 16;
const PAD_T = 12;
const PAD_B = 22;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_T - PAD_B;
const Y_MIN = 3.0;
const Y_MAX = 5.0;

function ratingToY(r) {
  return PAD_T + PLOT_H - ((r - Y_MIN) / (Y_MAX - Y_MIN)) * PLOT_H;
}

function dayToX(i, total) {
  return PAD_L + (i / (total - 1)) * PLOT_W;
}

function buildPath(ratings) {
  return ratings.map((r, i) => {
    const x = dayToX(i, ratings.length);
    const y = ratingToY(r);
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
}

function buildAreaPath(ratings) {
  const line = ratings.map((r, i) => {
    const x = dayToX(i, ratings.length);
    const y = ratingToY(r);
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  const lastX = dayToX(ratings.length - 1, ratings.length);
  const firstX = dayToX(0, ratings.length);
  const bottom = PAD_T + PLOT_H;
  return `${line} L${lastX.toFixed(1)},${bottom} L${firstX.toFixed(1)},${bottom} Z`;
}

/* ── Alert Icon ── */
function AlertIcon() {
  return (
    <svg className="pmp__alert-icon" viewBox="0 0 16 16" fill="currentColor">
      <path d="M8 1L1 14h14L8 1zm0 4.5v4h0V5.5zm0 5.5a.75.75 0 100 1.5.75.75 0 000-1.5z" />
    </svg>
  );
}

/* ── Sparkline Chart (pure SVG) ── */
function RatingSparkline({ ratings }) {
  const thresholdY = ratingToY(THRESHOLD);
  const gridValues = [5.0, 4.5, 4.0, 3.5, 3.0];
  const xLabelInterval = 5;

  return (
    <svg className="pmp__sparkline" viewBox={`0 0 ${SVG_W} ${SVG_H}`} preserveAspectRatio="none">
      {/* Y-axis grid lines + labels */}
      {gridValues.map(v => {
        const y = ratingToY(v);
        return (
          <g key={v}>
            <line className="pmp__grid-line" x1={PAD_L} y1={y} x2={SVG_W - PAD_R} y2={y} />
            <text className="pmp__grid-label" x={PAD_L - 6} y={y + 3} textAnchor="end">
              {v.toFixed(1)}
            </text>
          </g>
        );
      })}

      {/* X-axis day labels */}
      {ratings.map((_, i) =>
        i % xLabelInterval === 0 || i === ratings.length - 1 ? (
          <text key={i} className="pmp__x-label" x={dayToX(i, ratings.length)} y={SVG_H - 2}>
            D{i + 1}
          </text>
        ) : null
      )}

      {/* Threshold line */}
      <line
        className="pmp__threshold-line"
        x1={PAD_L}
        y1={thresholdY}
        x2={SVG_W - PAD_R}
        y2={thresholdY}
      />
      <text className="pmp__threshold-label" x={SVG_W - PAD_R + 4} y={thresholdY + 3}>
        {THRESHOLD}
      </text>

      {/* Area fill */}
      <path className="pmp__sparkline-area" d={buildAreaPath(ratings)} />

      {/* Line */}
      <path className="pmp__sparkline-path" d={buildPath(ratings)} />

      {/* Data dots */}
      {ratings.map((r, i) => (
        <circle
          key={i}
          className={r < THRESHOLD ? 'pmp__sparkline-dot--below' : 'pmp__sparkline-dot'}
          cx={dayToX(i, ratings.length)}
          cy={ratingToY(r)}
          r={3}
        />
      ))}
    </svg>
  );
}

/* ══════════════════════════════════════════════════
   Main: Performance Metrics Panel
   ══════════════════════════════════════════════════ */
export default function PerformanceMetricsPanel() {
  const [selectedId, setSelectedId] = useState(DRIVERS[0].id);

  const driver = useMemo(
    () => DRIVERS.find(d => d.id === selectedId) || DRIVERS[0],
    [selectedId]
  );

  const currentRating = driver.ratings[driver.ratings.length - 1];
  const prevRating = driver.ratings[driver.ratings.length - 2];
  const delta = currentRating - prevRating;
  const avgRating = (driver.ratings.reduce((s, v) => s + v, 0) / driver.ratings.length).toFixed(2);
  const belowCount = driver.ratings.filter(r => r < THRESHOLD).length;
  const isBelowThreshold = currentRating < THRESHOLD;

  /* Rating distribution for breakdown */
  const distribution = useMemo(() => {
    const buckets = { '5★': 0, '4★': 0, '3★': 0, '2★': 0, '1★': 0 };
    driver.ratings.forEach(r => {
      const key = `${Math.min(5, Math.max(1, Math.floor(r)))}★`;
      if (buckets[key] !== undefined) buckets[key]++;
    });
    const max = Math.max(...Object.values(buckets), 1);
    return Object.entries(buckets).map(([label, count]) => ({
      label,
      count,
      pct: (count / max) * 100,
      danger: label === '1★' || label === '2★',
    }));
  }, [driver]);

  return (
    <section className="pmp" role="region" aria-label="Performance Metrics Panel">
      {/* Header */}
      <div className="pmp__header">
        <h2 className="pmp__title">Performance Metrics</h2>
        <select
          className="pmp__driver-select"
          value={selectedId}
          onChange={e => setSelectedId(e.target.value)}
          aria-label="Select driver"
        >
          {DRIVERS.map(d => (
            <option key={d.id} value={d.id}>{d.name} — {d.id}</option>
          ))}
        </select>
      </div>

      {/* Threshold Breach Alert */}
      <div
        className={`pmp__alert${isBelowThreshold ? ' pmp__alert--visible' : ''}`}
        role="alert"
      >
        <AlertIcon />
        <span className="pmp__alert-text">Warning: Rating Threshold Breached</span>
      </div>

      {/* Summary Stats */}
      <div className="pmp__stats">
        <div className="pmp__stat">
          <span className="pmp__stat-label">Current Rating</span>
          <span className={`pmp__stat-value${isBelowThreshold ? ' pmp__stat-value--danger' : ' pmp__stat-value--ok'}`}>
            {currentRating.toFixed(1)}
          </span>
          <span className={`pmp__stat-delta${delta < 0 ? ' pmp__stat-delta--down' : ' pmp__stat-delta--up'}`}>
            {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(1)} vs prev
          </span>
        </div>
        <div className="pmp__stat">
          <span className="pmp__stat-label">30-Day Avg</span>
          <span className="pmp__stat-value">{avgRating}</span>
        </div>
        <div className="pmp__stat">
          <span className="pmp__stat-label">Days Below {THRESHOLD}</span>
          <span className={`pmp__stat-value${belowCount > 0 ? ' pmp__stat-value--danger' : ''}`}>
            {belowCount}
          </span>
        </div>
        <div className="pmp__stat">
          <span className="pmp__stat-label">Total Trips</span>
          <span className="pmp__stat-value">{driver.totalTrips}</span>
        </div>
        <div className="pmp__stat">
          <span className="pmp__stat-label">Complaints</span>
          <span className={`pmp__stat-value${driver.complaints > 5 ? ' pmp__stat-value--danger' : ''}`}>
            {driver.complaints}
          </span>
        </div>
      </div>

      {/* Sparkline Chart */}
      <div className="pmp__chart-wrap">
        <div className="pmp__chart-head">
          <span className="pmp__chart-title">Rating — Last 30 Days</span>
          <div className="pmp__chart-legend">
            <span className="pmp__legend-item">
              <span className="pmp__legend-line pmp__legend-line--rating" />
              Rating
            </span>
            <span className="pmp__legend-item">
              <span className="pmp__legend-line pmp__legend-line--threshold" />
              Min Threshold ({THRESHOLD})
            </span>
          </div>
        </div>
        <RatingSparkline ratings={driver.ratings} />
      </div>

      {/* Rating Distribution Breakdown */}
      <div className="pmp__breakdown">
        <div className="pmp__breakdown-title">Rating Distribution</div>
        {distribution.map(({ label, count, pct, danger }) => (
          <div className="pmp__breakdown-row" key={label}>
            <span className="pmp__breakdown-label">{label}</span>
            <div className="pmp__breakdown-bar-wrap">
              <div
                className={`pmp__breakdown-bar${danger ? ' pmp__breakdown-bar--danger' : ''}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="pmp__breakdown-value">{count}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
