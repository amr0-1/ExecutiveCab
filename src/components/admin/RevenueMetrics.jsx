// ═══════════════════════════════════════════════════════════════════════════
//  RevenueMetrics.jsx — Admin Revenue & KPI Dashboard
//
//  Now fetches from GET /api/admin/metrics/revenue (via adminApi).
//  Mock GLOBAL_METRICS import has been eradicated.
//
//  Metrics displayed:
//    • Total Daily Revenue   — Slot-machine rolling counter (₹)
//    • Active Surge Zones    — Static count with colour accent
//    • Completed Rides       — Rolling counter driven by API seed
//
//  Revenue auto-increments on an interval for visual polish,
//  but initial values are seeded from the live database.
// ═══════════════════════════════════════════════════════════════════════════

import { useReducer, useEffect, useRef, useState, useCallback } from 'react';
import { getRevenueMetrics } from '../../api/adminApi';
import './RevenueMetrics.css';

// ─── Slot-machine digit (adapted from TopLiveBadge) ───────────────────────

function slotReducer(state, action) {
  switch (action.type) {
    case 'START':
      return { current: action.next, previous: state.current, animating: true };
    case 'DONE':
      return { ...state, previous: null, animating: false };
    default:
      return state;
  }
}

function SlotDigit({ digit, size = 'md' }) {
  const [state, dispatch] = useReducer(slotReducer, {
    current: digit, previous: null, animating: false,
  });
  const { current, previous, animating } = state;
  const timerRef = useRef(null);

  useEffect(() => {
    if (digit === current) return;
    clearTimeout(timerRef.current);
    dispatch({ type: 'START', next: digit });
    timerRef.current = setTimeout(
      () => dispatch({ type: 'DONE' }),
      size === 'lg' ? 380 : 300,
    );
    return () => clearTimeout(timerRef.current);
  }, [digit]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <span className={`rm-slot-digit rm-slot-digit--${size}`} aria-hidden="true">
      {animating && previous !== null && (
        <span key={`out-${previous}`} className={`rm-slot-face rm-slot-face--out rm-slot-face--out-${size}`}>
          {previous}
        </span>
      )}
      <span
        key={`in-${digit}-${animating}`}
        className={`rm-slot-face rm-slot-face--in${animating ? ` rm-slot-face--in-active rm-slot-face--in-active-${size}` : ''}`}
      >
        {current}
      </span>
    </span>
  );
}

// ─── Render a numeric string as individual rolling digits ─────────────────
function RollingNumber({ value, prefix = '', suffix = '', size = 'md' }) {
  const str = String(value);
  return (
    <span className="rm-rolling-number" aria-label={`${prefix}${value}${suffix}`}>
      {prefix && <span className="rm-rolling-prefix">{prefix}</span>}
      {str.split('').map((ch, i) =>
        /\d/.test(ch)
          ? <SlotDigit key={i} digit={ch} size={size} />
          : <span key={i} className={`rm-slot-digit rm-slot-digit--static rm-slot-digit--${size}`}>{ch}</span>
      )}
      {suffix && <span className="rm-rolling-suffix">{suffix}</span>}
    </span>
  );
}

// ─── Single KPI card ──────────────────────────────────────────────────────
function MetricCard({ label, badge, children, accent }) {
  return (
    <div className={`rm-card${accent ? ` rm-card--${accent}` : ''}`}>
      <div className="rm-card__header">
        <span className="rm-card__label">{label}</span>
        {badge && <span className="rm-card__badge">{badge}</span>}
      </div>
      <div className="rm-card__body">{children}</div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────
export default function RevenueMetrics() {
  // State seeded from API
  const [revenue,        setRevenue]        = useState(0);
  const [completedRides, setCompletedRides] = useState(0);
  const [surgeZones,     setSurgeZones]     = useState(1);
  const [loading,        setLoading]        = useState(true);
  const [error,          setError]          = useState(null);

  // ── Fetch metrics from API ─────────────────────────────────────────────
  const fetchMetrics = useCallback(async () => {
    try {
      setError(null);
      const data = await getRevenueMetrics();
      const m = data.metrics;
      setRevenue(m.todayRevenue || m.totalRevenue || 0);
      setCompletedRides(m.totalCompletedRides || 0);
      setSurgeZones(Math.max(1, Math.ceil(m.currentSurgeMultiplier)));
    } catch (err) {
      setError(err.message || 'Failed to load metrics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  // ── Live simulation: a ride completes every 8–14 s ────────────────────
  useEffect(() => {
    if (loading) return;
    let timeoutId;
    function scheduleNextRide() {
      const delay = 8000 + Math.random() * 6000; // 8–14 s
      timeoutId = setTimeout(() => {
        // Each completed ride adds ₹80–₹420 to revenue
        const fare = Math.round(80 + Math.random() * 340);
        setRevenue   ((prev) => prev + fare);
        setCompletedRides((prev) => prev + 1);

        // Surge zones drift occasionally
        if (Math.random() < 0.22) {
          setSurgeZones((prev) => Math.max(1, Math.min(6, prev + (Math.random() < 0.55 ? 1 : -1))));
        }

        scheduleNextRide();
      }, delay);
    }
    scheduleNextRide();
    return () => clearTimeout(timeoutId);
  }, [loading]);

  // ── Format revenue with Indian locale thousands separator ─────────────
  const formattedRevenue = revenue.toLocaleString('en-IN');

  // ── Loading state ─────────────────────────────────────────────────────
  if (loading) {
    return (
      <section className="rm-panel" aria-label="Revenue metrics">
        <header className="rm-header">
          <span className="rm-header__eyebrow">TODAY · LIVE</span>
          <h2 className="rm-header__title">REVENUE METRICS</h2>
        </header>
        <div className="rm-grid">
          <MetricCard label="TOTAL DAILY REVENUE" badge="LOADING" accent="revenue">
            <span className="rm-loading-text">Loading…</span>
          </MetricCard>
          <MetricCard label="SURGE ZONES" accent={null}>
            <span className="rm-loading-text">—</span>
          </MetricCard>
          <MetricCard label="COMPLETED RIDES" badge="TODAY" accent="rides">
            <span className="rm-loading-text">—</span>
          </MetricCard>
        </div>
      </section>
    );
  }

  // ── Error state ───────────────────────────────────────────────────────
  if (error) {
    return (
      <section className="rm-panel" aria-label="Revenue metrics">
        <header className="rm-header">
          <span className="rm-header__eyebrow">TODAY · LIVE</span>
          <h2 className="rm-header__title">REVENUE METRICS</h2>
        </header>
        <div className="rm-error-card" role="alert">
          <span style={{ fontSize: 20 }}>⚠</span>
          <span className="rm-error-text">{error}</span>
          <button className="rm-error-retry" onClick={fetchMetrics}>↻ Retry</button>
        </div>
      </section>
    );
  }

  return (
    <section className="rm-panel" aria-label="Revenue metrics">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <header className="rm-header">
        <span className="rm-header__eyebrow">TODAY · LIVE</span>
        <h2 className="rm-header__title">REVENUE METRICS</h2>
      </header>

      {/* ── KPI Cards grid ──────────────────────────────────────────────── */}
      <div className="rm-grid">

        {/* Card 1 — Total Daily Revenue: full-width, large rolling digits */}
        <MetricCard
          label="TOTAL DAILY REVENUE"
          badge="LIVE"
          accent="revenue"
        >
          <RollingNumber value={formattedRevenue} prefix="₹" size="lg" />
        </MetricCard>

        {/* Card 2 — Active Surge Zones */}
        <MetricCard
          label="SURGE ZONES"
          badge={surgeZones > 3 ? 'HIGH' : surgeZones > 1 ? 'MED' : 'LOW'}
          accent={surgeZones > 3 ? 'surge-high' : surgeZones > 1 ? 'surge-med' : null}
        >
          <span className="rm-surge-count">{surgeZones}</span>
          <span className="rm-surge-unit">active zones</span>
        </MetricCard>

        {/* Card 3 — Completed Rides */}
        <MetricCard
          label="COMPLETED RIDES"
          badge="TODAY"
          accent="rides"
        >
          <RollingNumber value={completedRides} size="md" />
        </MetricCard>

      </div>

      {/* ── Spark bar — visual rhythm of revenue cadence ─────────────── */}
      <RevenueSparkBar revenue={revenue} />

    </section>
  );
}

// ─── Spark bar: last 12 revenue tick heights ─────────────────────────────
const MAX_BARS = 12;

function RevenueSparkBar({ revenue }) {
  const [bars, setBars] = useState(() => Array.from({ length: MAX_BARS }, () => 0.1));
  const prevRevRef = useRef(revenue);

  useEffect(() => {
    const delta = revenue - prevRevRef.current;
    if (delta <= 0) return;
    prevRevRef.current = revenue;
    const height = Math.min(1.0, Math.max(0.15, delta / 450));
    setBars((prev) => [...prev.slice(-(MAX_BARS - 1)), height]);
  }, [revenue]);

  return (
    <div className="rm-spark" aria-hidden="true">
      {bars.map((h, i) => (
        <div
          key={i}
          className="rm-spark__bar"
          style={{
            height:   `${h * 100}%`,
            opacity:  0.20 + (i / MAX_BARS) * 0.65,
          }}
        />
      ))}
    </div>
  );
}
