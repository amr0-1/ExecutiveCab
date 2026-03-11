// ═══════════════════════════════════════════════════════════════════════════
//  EarningsLedger.jsx — Financial dashboard: earnings, commission, payout
//
//  Top row: Three "Smoked Glass" metric cards
//    1. Total Earnings      — Large ₹ amount (JetBrains Mono)
//    2. Platform Commission — 15% rate, amber accent
//    3. Driver Payout       — Slot-machine rolling number animation
//
//  Metallic segmented control: Daily / Weekly / Monthly toggle
//  Bottom: Dense breakdown table with per-period rows
//
//  Every number, date, distance, ₹ symbol → JetBrains Mono
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useReducer, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import './EarningsLedger.css';

// ─── Commission rate ──────────────────────────────────────────────────────
const COMMISSION_RATE = 0.15;

// ─── Period configurations ────────────────────────────────────────────────
const PERIODS = [
  { key: 'daily',   label: 'Daily'   },
  { key: 'weekly',  label: 'Weekly'  },
  { key: 'monthly', label: 'Monthly' },
];

// ─── Deterministic mock data generator ────────────────────────────────────
function seedHash(str, salt = 0) {
  let h = salt;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function generateDailyData(count = 30) {
  const rows = [];
  const base = new Date('2026-03-10');
  for (let i = 0; i < count; i++) {
    const date = new Date(base);
    date.setDate(date.getDate() - i);
    const hash = seedHash('earn', i * 6271);
    const rides = 8 + (hash % 24);
    const gross = Math.round(2800 + (hash % 9200));
    const totalKm = (rides * (3.5 + (hash % 120) / 10)).toFixed(1);
    rows.push({
      label: formatDate(date),
      rides,
      gross,
      commission: Math.round(gross * COMMISSION_RATE),
      net: Math.round(gross * (1 - COMMISSION_RATE)),
      perKm: (gross / parseFloat(totalKm)).toFixed(1),
    });
  }
  return rows;
}

function generateWeeklyData(count = 12) {
  const rows = [];
  const base = new Date('2026-03-10');
  for (let i = 0; i < count; i++) {
    const weekEnd = new Date(base);
    weekEnd.setDate(weekEnd.getDate() - i * 7);
    const weekStart = new Date(weekEnd);
    weekStart.setDate(weekStart.getDate() - 6);
    const hash = seedHash('week', i * 4391);
    const rides = 48 + (hash % 92);
    const gross = Math.round(18000 + (hash % 42000));
    const totalKm = (rides * (4.2 + (hash % 80) / 10)).toFixed(1);
    rows.push({
      label: `${formatDate(weekStart)} — ${formatDate(weekEnd)}`,
      rides,
      gross,
      commission: Math.round(gross * COMMISSION_RATE),
      net: Math.round(gross * (1 - COMMISSION_RATE)),
      perKm: (gross / parseFloat(totalKm)).toFixed(1),
    });
  }
  return rows;
}

function generateMonthlyData(count = 6) {
  const rows = [];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const base = new Date('2026-03-01');
  for (let i = 0; i < count; i++) {
    const d = new Date(base);
    d.setMonth(d.getMonth() - i);
    const hash = seedHash('month', i * 8147);
    const rides = 180 + (hash % 220);
    const gross = Math.round(68000 + (hash % 132000));
    const totalKm = (rides * (4.8 + (hash % 60) / 10)).toFixed(1);
    rows.push({
      label: `${months[d.getMonth()]} ${d.getFullYear()}`,
      rides,
      gross,
      commission: Math.round(gross * COMMISSION_RATE),
      net: Math.round(gross * (1 - COMMISSION_RATE)),
      perKm: (gross / parseFloat(totalKm)).toFixed(1),
    });
  }
  return rows;
}

function formatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ─── Slot-machine digit (adapted from RevenueMetrics) ─────────────────────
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

function SlotDigit({ digit }) {
  const [state, dispatch] = useReducer(slotReducer, {
    current: digit, previous: null, animating: false,
  });
  const { current, previous, animating } = state;
  const timerRef = useRef(null);

  useEffect(() => {
    if (digit === current) return;
    clearTimeout(timerRef.current);
    dispatch({ type: 'START', next: digit });
    timerRef.current = setTimeout(() => dispatch({ type: 'DONE' }), 380);
    return () => clearTimeout(timerRef.current);
  }, [digit]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <span className="eld__slot-digit" aria-hidden="true">
      {animating && previous !== null && (
        <span key={`out-${previous}`} className="eld__slot-face eld__slot-face--out">
          {previous}
        </span>
      )}
      <span
        key={`in-${digit}-${animating}`}
        className={`eld__slot-face eld__slot-face--in${animating ? ' eld__slot-face--in-active' : ''}`}
      >
        {current}
      </span>
    </span>
  );
}

// ─── Rolling number render ────────────────────────────────────────────────
function RollingPayout({ value }) {
  const str = value.toLocaleString('en-IN');
  return (
    <span className="eld__rolling-number" aria-label={`₹${str}`}>
      <span className="eld__rolling-prefix">₹</span>
      {str.split('').map((ch, i) =>
        /\d/.test(ch)
          ? <SlotDigit key={i} digit={ch} />
          : <span key={i} className="eld__slot-digit eld__slot-digit--static">{ch}</span>
      )}
    </span>
  );
}

// ─── Main component ──────────────────────────────────────────────────────
export default function EarningsLedger() {
  const [activePeriod, setActivePeriod] = useState('daily');
  const segRef = useRef(null);
  const [indicatorStyle, setIndicatorStyle] = useState({});

  // Generate data per period
  const dataMap = useMemo(() => ({
    daily:   generateDailyData(),
    weekly:  generateWeeklyData(),
    monthly: generateMonthlyData(),
  }), []);

  const rows = dataMap[activePeriod];

  // ── Aggregate totals for top cards ─────────────────────────────────────
  const totals = useMemo(() => {
    const totalGross = rows.reduce((s, r) => s + r.gross, 0);
    const totalComm = rows.reduce((s, r) => s + r.commission, 0);
    const totalNet = rows.reduce((s, r) => s + r.net, 0);
    const totalRides = rows.reduce((s, r) => s + r.rides, 0);
    return { totalGross, totalComm, totalNet, totalRides };
  }, [rows]);

  // ── Segmented control indicator position ───────────────────────────────
  const updateIndicator = useCallback(() => {
    if (!segRef.current) return;
    const activeBtn = segRef.current.querySelector('.eld__seg-btn--active');
    if (!activeBtn) return;
    const segRect = segRef.current.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    setIndicatorStyle({
      left: btnRect.left - segRect.left,
      width: btnRect.width,
    });
  }, []);

  useEffect(() => {
    updateIndicator();
  }, [activePeriod, updateIndicator]);

  // Recalc on resize
  useEffect(() => {
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [updateIndicator]);

  const handlePeriodChange = useCallback((key) => {
    setActivePeriod(key);
  }, []);

  return (
    <section className="eld" aria-label="Earnings ledger">

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="eld__header">
        <div className="eld__header-left">
          <span className="eld__eyebrow">FINANCE · LEDGER</span>
          <h2 className="eld__title">Earnings Overview</h2>
        </div>
        <span className="eld__period-badge">
          {activePeriod === 'daily' ? '30 DAYS' : activePeriod === 'weekly' ? '12 WEEKS' : '6 MONTHS'}
        </span>
      </div>

      {/* ── Metallic Segmented Control ──────────────────────────────────── */}
      <div className="eld__seg-wrap">
        <div className="eld__seg" ref={segRef}>
          {/* Sliding indicator */}
          <motion.div
            className="eld__seg-indicator"
            animate={indicatorStyle}
            transition={{
              type: 'spring',
              stiffness: 400,
              damping: 28,
              mass: 0.85,
              restDelta: 0.001,
            }}
          />

          {PERIODS.map((p, i) => (
            <span key={p.key} style={{ display: 'contents' }}>
              {i > 0 && <span className="eld__seg-divider" />}
              <button
                type="button"
                className={`eld__seg-btn${activePeriod === p.key ? ' eld__seg-btn--active' : ''}`}
                onClick={() => handlePeriodChange(p.key)}
                aria-pressed={activePeriod === p.key}
              >
                {p.label}
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* ── Three Smoked Glass Metric Cards ─────────────────────────────── */}
      <div className="eld__cards">

        {/* Card 1 — Total Earnings */}
        <div className="eld__card eld__card--earnings">
          <div className="eld__card-header">
            <span className="eld__card-label">Total Earnings</span>
            <span className="eld__card-badge eld__card-badge--live">GROSS</span>
          </div>
          <div className="eld__card-body">
            <span className="eld__amount">
              <span className="eld__amount-symbol">₹</span>
              {totals.totalGross.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Card 2 — Platform Commission (15%) */}
        <div className="eld__card eld__card--commission">
          <div className="eld__card-header">
            <span className="eld__card-label">Platform Commission</span>
            <span className="eld__card-badge eld__card-badge--rate">15%</span>
          </div>
          <div className="eld__card-body">
            <span className="eld__amount eld__amount--commission">
              <span className="eld__amount-symbol">₹</span>
              {totals.totalComm.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Card 3 — Driver Payout (Slot-machine rolling animation) */}
        <div className="eld__card eld__card--payout">
          <div className="eld__card-header">
            <span className="eld__card-label">Driver Payout</span>
            <span className="eld__card-badge eld__card-badge--payout">NET</span>
          </div>
          <div className="eld__card-body">
            <RollingPayout value={totals.totalNet} />
          </div>
        </div>
      </div>

      {/* ── Breakdown Table ─────────────────────────────────────────────── */}
      <div className="eld__breakdown-header">
        <h3 className="eld__breakdown-title">Period Breakdown</h3>
        <span className="eld__breakdown-count">{rows.length} entries</span>
      </div>

      <div className="eld__table-wrap">
        <table className="eld__table" role="grid">
          <colgroup>
            <col className="eld__col-date" />
            <col className="eld__col-rides" />
            <col className="eld__col-gross" />
            <col className="eld__col-comm" />
            <col className="eld__col-net" />
            <col className="eld__col-perkm" />
          </colgroup>

          <thead className="eld__thead">
            <tr>
              <th className="eld__th" scope="col">Period</th>
              <th className="eld__th eld__th--right" scope="col">Rides</th>
              <th className="eld__th eld__th--right" scope="col">Gross</th>
              <th className="eld__th eld__th--right" scope="col">Commission</th>
              <th className="eld__th eld__th--right" scope="col">Net Payout</th>
              <th className="eld__th eld__th--right" scope="col">₹/km</th>
            </tr>
          </thead>

          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="eld__empty">
                  No earnings data available
                </td>
              </tr>
            )}

            {rows.map((row, idx) => (
              <motion.tr
                key={`${activePeriod}-${idx}`}
                className="eld__row"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.12, delay: idx * 0.015 }}
              >
                {/* Period label (date) — JetBrains Mono */}
                <td className="eld__td">
                  <span className="eld__cell-date">{row.label}</span>
                </td>

                {/* Rides count — JetBrains Mono */}
                <td className="eld__td">
                  <span className="eld__cell-rides">{row.rides}</span>
                </td>

                {/* Gross — JetBrains Mono ₹ */}
                <td className="eld__td">
                  <span className="eld__cell-gross">
                    <span className="eld__cell-symbol">₹</span>
                    {row.gross.toLocaleString('en-IN')}
                  </span>
                </td>

                {/* Commission — JetBrains Mono ₹ amber */}
                <td className="eld__td">
                  <span className="eld__cell-comm">
                    <span className="eld__cell-symbol">₹</span>
                    {row.commission.toLocaleString('en-IN')}
                  </span>
                </td>

                {/* Net Payout — JetBrains Mono ₹ emerald */}
                <td className="eld__td">
                  <span className="eld__cell-net">
                    <span className="eld__cell-symbol">₹</span>
                    {row.net.toLocaleString('en-IN')}
                  </span>
                </td>

                {/* Per km rate — JetBrains Mono */}
                <td className="eld__td">
                  <span className="eld__cell-perkm">
                    <span className="eld__cell-symbol">₹</span>{row.perKm}
                  </span>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Footer Totals ───────────────────────────────────────────────── */}
      <div className="eld__footer">
        <span className="eld__footer-stat">
          Total Rides: <strong>{totals.totalRides.toLocaleString('en-IN')}</strong>
          &nbsp;·&nbsp; Commission Rate: <strong>15%</strong>
        </span>
        <span className="eld__footer-net">
          Net Payout: <span className="eld__footer-net-value">₹{totals.totalNet.toLocaleString('en-IN')}</span>
        </span>
      </div>
    </section>
  );
}
