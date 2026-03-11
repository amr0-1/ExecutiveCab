import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatINR } from '../../../utils/currency';
import './DriverEarnings.css';

const HEAVY_SPRING = { damping: 24, stiffness: 130, mass: 1.2 };

const MOCK_DAILY = {
  gross: 4280,
  commission: 856,
  net: 3424,
  incentive: 200,
  trips: 12,
  peakBonus: 320,
};

const MOCK_WEEKLY = {
  gross: 24750,
  commission: 4950,
  net: 19800,
  incentive: 1400,
  trips: 74,
  peakBonus: 1800,
};

function EarningsRow({ label, value, highlight, mono = true }) {
  return (
    <div className={`de-row ${highlight ? 'de-row--highlight' : ''}`}>
      <span className="de-row__label">{label}</span>
      <span className={`de-row__value ${mono ? 'de-row__value--mono' : ''}`}>
        {value}
      </span>
    </div>
  );
}

export default function DriverEarnings() {
  const [period, setPeriod] = useState('daily');
  const [payoutRequested, setPayoutRequested] = useState(false);

  const data = period === 'daily' ? MOCK_DAILY : MOCK_WEEKLY;

  return (
    <motion.section
      className="de"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', ...HEAVY_SPRING }}
    >
      <div className="de__header">
        <h3 className="de__title">Earnings</h3>

        {/* Daily / Weekly toggle */}
        <div className="de__toggle">
          {['daily', 'weekly'].map((p) => (
            <button
              key={p}
              className={`de__toggle-btn ${period === p ? 'de__toggle-btn--active' : ''}`}
              onClick={() => setPeriod(p)}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
              {period === p && (
                <motion.div
                  className="de__toggle-indicator"
                  layoutId="earnings-toggle"
                  transition={{ type: 'spring', damping: 28, stiffness: 200 }}
                />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── Side-by-side layout: graph/breakdown + payout ── */}
      <div className="de__layout">
        <AnimatePresence mode="wait">
          <motion.div
            key={period}
            className="de__card"
            initial={{ opacity: 0, x: period === 'daily' ? -16 : 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: period === 'daily' ? 16 : -16 }}
            transition={{ type: 'spring', damping: 26, stiffness: 180 }}
          >
            {/* Hero amount */}
            <div className="de__hero">
              <span className="de__hero-currency">₹</span>
              <motion.span
                className="de__hero-amount"
                key={data.net}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', ...HEAVY_SPRING }}
              >
                {formatINR(data.net).replace('₹', '')}
              </motion.span>
              <span className="de__hero-label">Net Earnings</span>
            </div>

            <div className="de__divider" />

            {/* Breakdown */}
            <div className="de__breakdown">
              <EarningsRow label="Gross Fare" value={formatINR(data.gross)} />
              <EarningsRow
                label="Commission (20%)"
                value={`−${formatINR(data.commission)}`}
                highlight
              />
              <EarningsRow label="Peak Bonus" value={`+${formatINR(data.peakBonus)}`} />
              <EarningsRow label="Incentive" value={`+${formatINR(data.incentive)}`} />
              <EarningsRow label="Total Trips" value={data.trips} />
            </div>
          </motion.div>
        </AnimatePresence>

        {/* ── Payout / Withdrawal panel ── */}
        <motion.div
          className="de__payout-panel"
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', ...HEAVY_SPRING, delay: 0.1 }}
        >
          <h4 className="de__payout-title">Withdraw Earnings</h4>

          <div className="de__payout-balance">
            <span className="de__payout-balance-label">Available Balance</span>
            <span className="de__payout-balance-amount">{formatINR(data.net)}</span>
          </div>

          <div className="de__divider" />

          <motion.button
            className="de__payout-btn"
            whileHover={{ scale: 1.02, boxShadow: '0 0 24px rgba(200,191,176,0.25)' }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setPayoutRequested(true)}
            disabled={payoutRequested}
          >
            {payoutRequested ? (
              <span className="de__payout-confirmed">Payout Requested ✓</span>
            ) : (
              <>
                <span className="de__payout-icon">⟐</span>
                Request Payout
              </>
            )}
          </motion.button>
        </motion.div>
      </div>
    </motion.section>
  );
}
