// ═══════════════════════════════════════════════════════════════════════════
//  LiveAlertTicker.jsx — Persistent thin metallic alert banner
//
//  Fixed at the very top of the viewport. Cycles through mock operational
//  alerts with a cross-fade animation driven by Framer Motion.
//  Pure monospace typography. No backend — all data is mocked.
//
//  Usage:
//    <LiveAlertTicker />   ← drop anywhere; it's position: fixed.
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './LiveAlertTicker.css';

// ─── Mock alert feed ─────────────────────────────────────────────────────
const MOCK_ALERTS = [
  { id: 1, text: 'SURGE SPIKE: ZONE 4 — 3.2× MULTIPLIER',         level: 'critical' },
  { id: 2, text: 'PAYMENT RISK: TRIP #881 — CARD DECLINED',        level: 'warning'  },
  { id: 3, text: 'DRIVER OFFLINE: FL-033 — NO HEARTBEAT 12 MIN',   level: 'warning'  },
  { id: 4, text: 'SLA BREACH: AVG PICKUP > 9 MIN IN SECTOR 7',     level: 'critical' },
  { id: 5, text: 'MAINTENANCE: FL-017 — SERVICE OVERDUE 320 KM',   level: 'info'     },
  { id: 6, text: 'GEOFENCE EXIT: TRIP #904 — ROUTE DEVIATION',     level: 'warning'  },
  { id: 7, text: 'CAPACITY ALERT: 94% FLEET UTILIZATION',          level: 'critical' },
  { id: 8, text: 'DISPUTE FILED: TRIP #867 — FARE MISMATCH ₹140',  level: 'info'     },
];

const CYCLE_INTERVAL_MS = 3800;

// ─── Current time display ────────────────────────────────────────────────
function useClockLabel() {
  const [time, setTime] = useState(() => formatTime());
  useEffect(() => {
    const id = setInterval(() => setTime(formatTime()), 30_000);
    return () => clearInterval(id);
  }, []);
  return time;
}

function formatTime() {
  const now = new Date();
  return now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

// ─── Main export ─────────────────────────────────────────────────────────
export default function LiveAlertTicker() {
  const [index, setIndex] = useState(0);
  const clock = useClockLabel();

  // Cycle through alerts
  useEffect(() => {
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % MOCK_ALERTS.length);
    }, CYCLE_INTERVAL_MS);
    return () => clearInterval(id);
  }, []);

  const alert = MOCK_ALERTS[index];

  return (
    <div className="alert-ticker" role="status" aria-live="polite" aria-label="Live operational alerts">

      {/* Pulsing severity pip */}
      <span className="alert-ticker__pip" aria-hidden="true" />

      {/* Alert message track with cross-fade */}
      <div className="alert-ticker__track">
        <AnimatePresence mode="wait">
          <motion.span
            key={alert.id}
            className={`alert-ticker__message alert-ticker__message--${alert.level}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {alert.text}
          </motion.span>
        </AnimatePresence>
      </div>

      {/* Timestamp */}
      <span className="alert-ticker__time" aria-label="Current time">
        {clock}
      </span>
    </div>
  );
}
