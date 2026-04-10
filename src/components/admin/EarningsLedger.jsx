// ═══════════════════════════════════════════════════════════════════════════
//  EarningsLedger.jsx — Financial dashboard: earnings, commission, payout
//
//  Now fetches from GET /api/admin/transactions via adminApi.
//  Deterministic mock generators have been eradicated.
//
//  Top row: Three "Smoked Glass" metric cards
//    1. Total Earnings      — Large ₹ amount (JetBrains Mono)
//    2. Platform Commission — 15% rate, amber accent
//    3. Driver Payout       — Slot-machine rolling number animation
//
//  Bottom: Paginated transaction table from live database
//  Every number, date, distance, ₹ symbol → JetBrains Mono
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useReducer, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import './EarningsLedger.css';
import { getTransactions } from '../../api/adminApi';

// ─── Commission rate ──────────────────────────────────────────────────────
const COMMISSION_RATE = 0.15;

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

// ─── Format date ──────────────────────────────────────────────────────────
function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ─── Main component ──────────────────────────────────────────────────────
export default function EarningsLedger() {
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ── Fetch transactions from API ────────────────────────────────────────
  const fetchData = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      setError(null);
      const data = await getTransactions({ page, limit: 20 });
      setTransactions(data.transactions ?? []);
      setPagination(data.pagination ?? { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load transactions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(1);
  }, [fetchData]);

  // ── Aggregate totals ───────────────────────────────────────────────────
  const totals = useMemo(() => {
    const completed = transactions.filter((t) => t.status === 'completed');
    const totalGross = completed.reduce((s, t) => s + (t.amount || 0), 0);
    const totalComm = Math.round(totalGross * COMMISSION_RATE);
    const totalNet = totalGross - totalComm;
    return { totalGross, totalComm, totalNet, count: completed.length };
  }, [transactions]);

  const handlePageChange = useCallback((newPage) => {
    fetchData(newPage);
  }, [fetchData]);

  // ── Loading state ─────────────────────────────────────────────────────
  if (loading && transactions.length === 0) {
    return (
      <section className="eld" aria-label="Earnings ledger">
        <div className="eld__header">
          <div className="eld__header-left">
            <span className="eld__eyebrow">FINANCE · LEDGER</span>
            <h2 className="eld__title">Earnings Overview</h2>
          </div>
          <span className="eld__period-badge">LOADING</span>
        </div>
        <div className="eld__cards">
          <div className="eld__card eld__card--earnings">
            <div className="eld__card-header">
              <span className="eld__card-label">Total Earnings</span>
            </div>
            <div className="eld__card-body">
              <span className="eld__amount" style={{ opacity: 0.3 }}>Loading…</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ── Error state ───────────────────────────────────────────────────────
  if (error && transactions.length === 0) {
    return (
      <section className="eld" aria-label="Earnings ledger">
        <div className="eld__header">
          <div className="eld__header-left">
            <span className="eld__eyebrow">FINANCE · LEDGER</span>
            <h2 className="eld__title">Earnings Overview</h2>
          </div>
        </div>
        <div style={{ textAlign: 'center', padding: '40px 16px' }} role="alert">
          <span style={{ fontSize: 20, display: 'block', marginBottom: 8, color: 'rgba(255,100,100,0.7)' }}>⚠</span>
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: 'rgba(255,100,100,0.6)' }}>{error}</span>
          <br />
          <button
            onClick={() => fetchData(1)}
            style={{
              marginTop: 12, padding: '6px 16px', borderRadius: 4,
              border: '1px solid rgba(74,222,128,0.3)', background: 'rgba(74,222,128,0.08)',
              color: 'rgba(74,222,128,0.8)', cursor: 'pointer',
              fontFamily: "'JetBrains Mono', monospace", fontSize: 10,
            }}
          >
            ↻ Retry
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="eld" aria-label="Earnings ledger">

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="eld__header">
        <div className="eld__header-left">
          <span className="eld__eyebrow">FINANCE · LEDGER</span>
          <h2 className="eld__title">Earnings Overview</h2>
        </div>
        <span className="eld__period-badge">
          {pagination.total} TRANSACTIONS
        </span>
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
        <h3 className="eld__breakdown-title">Transaction Ledger</h3>
        <span className="eld__breakdown-count">{transactions.length} entries</span>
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
              <th className="eld__th" scope="col">Date</th>
              <th className="eld__th" scope="col">Type</th>
              <th className="eld__th eld__th--right" scope="col">Amount</th>
              <th className="eld__th eld__th--right" scope="col">Commission</th>
              <th className="eld__th eld__th--right" scope="col">Net</th>
              <th className="eld__th" scope="col">Status</th>
            </tr>
          </thead>

          <tbody>
            {transactions.length === 0 && (
              <tr>
                <td colSpan={6} className="eld__empty">
                  No transactions recorded yet
                </td>
              </tr>
            )}

            {transactions.map((txn, idx) => {
              const gross = txn.amount || 0;
              const comm = Math.round(gross * COMMISSION_RATE);
              const net = gross - comm;

              return (
                <motion.tr
                  key={txn._id || idx}
                  className="eld__row"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.12, delay: idx * 0.015 }}
                >
                  <td className="eld__td">
                    <span className="eld__cell-date">{fmtDate(txn.createdAt)}</span>
                  </td>

                  <td className="eld__td">
                    <span className="eld__cell-rides">
                      {(txn.type || '—').replace(/_/g, ' ')}
                    </span>
                  </td>

                  <td className="eld__td">
                    <span className="eld__cell-gross">
                      <span className="eld__cell-symbol">₹</span>
                      {gross.toLocaleString('en-IN')}
                    </span>
                  </td>

                  <td className="eld__td">
                    <span className="eld__cell-comm">
                      <span className="eld__cell-symbol">₹</span>
                      {comm.toLocaleString('en-IN')}
                    </span>
                  </td>

                  <td className="eld__td">
                    <span className="eld__cell-net">
                      <span className="eld__cell-symbol">₹</span>
                      {net.toLocaleString('en-IN')}
                    </span>
                  </td>

                  <td className="eld__td">
                    <span className={`eld__status eld__status--${txn.status || 'pending'}`}>
                      {txn.status || 'pending'}
                    </span>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── Pagination Controls ───────────────────────────────────────────── */}
      {pagination.pages > 1 && (
        <div className="eld__footer" style={{ justifyContent: 'center', gap: 12 }}>
          <button
            className="eld__page-btn"
            disabled={!pagination.hasPrev}
            onClick={() => handlePageChange(pagination.page - 1)}
          >
            ← Prev
          </button>
          <span className="eld__footer-stat">
            Page <strong>{pagination.page}</strong> of <strong>{pagination.pages}</strong>
          </span>
          <button
            className="eld__page-btn"
            disabled={!pagination.hasNext}
            onClick={() => handlePageChange(pagination.page + 1)}
          >
            Next →
          </button>
        </div>
      )}

      {/* ── Footer Totals ───────────────────────────────────────────────── */}
      <div className="eld__footer">
        <span className="eld__footer-stat">
          Total: <strong>{totals.count}</strong> completed
          &nbsp;·&nbsp; Commission Rate: <strong>15%</strong>
        </span>
        <span className="eld__footer-net">
          Net Payout: <span className="eld__footer-net-value">₹{totals.totalNet.toLocaleString('en-IN')}</span>
        </span>
      </div>
    </section>
  );
}
