// ═══════════════════════════════════════════════════════════════════════════
//  SystemHealthPanel.jsx — High-density "Smoked Glass" health metrics panel
//
//  Layout:
//    ┌──────────────────────────────────┐
//    │ ● SYSTEM HEALTH       13:42 IST  │
//    ├──────────────────────────────────┤
//    │ ┃ Online Drivers          42     │  ← Matte Platinum (healthy)
//    │ ┃ Avg Response Time      3.2s    │  ← Matte Platinum (healthy)
//    │ ┃ Failed Assignments       7     │  ← Amber (degraded) or charcoal
//    ├──────────────────────────────────┤
//    │ LAST SYNC          ALL NOMINAL   │
//    └──────────────────────────────────┘
//
//  Pure UI — all data is mocked inline.
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import './SystemHealthPanel.css';

const baseIcons = {
  sockets: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  latency: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  uptime: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  )
};

// ─── Clock hook ──────────────────────────────────────────────────────────
function useTimeLabel() {
  const [label, setLabel] = useState(() => fmtTime());
  useEffect(() => {
    const id = setInterval(() => setLabel(fmtTime()), 30_000);
    return () => clearInterval(id);
  }, []);
  return label;
}

function fmtTime() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  }) + ' IST';
}

// ─── Card sub-component ──────────────────────────────────────────────────
function MetricCard({ metric, delay }) {
  return (
    <motion.div
      className={`shp-card shp-card--${metric.status}`}
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="shp-card__icon">
        {metric.icon}
      </div>
      <div className="shp-card__body">
        <span className="shp-card__label">{metric.label}</span>
        <span className="shp-card__value">{metric.value}</span>
        <span className="shp-card__sub">{metric.sub}</span>
      </div>
    </motion.div>
  );
}

export default function SystemHealthPanel() {
  const time = useTimeLabel();
  const [metrics, setMetrics] = useState([]);
  const [hasDegraded, setHasDegraded] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchHealth = async () => {
      try {
        const token = localStorage.getItem('executive_token');
        const res = await fetch('/api/admin/health', {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        const data = await res.json();
        if (active && data.success) {
           const { activeSockets, dbLatencyMs, uptime } = data.health;
           setMetrics([
             {
               id: 'sockets',
               label: 'Active Socket Clients',
               value: (activeSockets || 0).toString(),
               sub: 'live real-time links',
               status: 'healthy',
               icon: baseIcons.sockets
             },
             {
               id: 'latency',
               label: 'DB Response Time',
               value: `${dbLatencyMs}ms`,
               sub: 'MongoDB ping',
               status: dbLatencyMs < 200 ? 'healthy' : 'degraded',
               icon: baseIcons.latency
             },
             {
               id: 'uptime',
               label: 'Server Uptime',
               value: `${Math.floor(uptime/3600)}h`,
               sub: 'process uptime',
               status: 'healthy',
               icon: baseIcons.uptime
             }
           ]);
           setHasDegraded(dbLatencyMs >= 200);
        }
      } catch (err) {}
    };

    fetchHealth();
    const interval = setInterval(fetchHealth, 15000);
    return () => { active = false; clearInterval(interval); };
  }, []);

  const overallStatus = hasDegraded ? 'degraded' : 'ok';

  return (
    <motion.div
      className="shp"
      role="region"
      aria-label="System health metrics"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Header */}
      <div className="shp__header">
        <span className="shp__header-pip" aria-hidden="true" />
        <span className="shp__header-title">System Health</span>
        <span className="shp__header-time">{time}</span>
      </div>

      {/* Metric cards */}
      <div className="shp__grid">
        {metrics.map((metric, i) => (
          <MetricCard key={metric.id} metric={metric} delay={0.1 + i * 0.1} />
        ))}
      </div>

      {/* Footer */}
      <div className="shp__footer">
        <span className="shp__footer-label">Last Sync</span>
        <span className={`shp__footer-status shp__footer-status--${overallStatus}`}>
          <span className={`shp__footer-dot shp__footer-dot--${overallStatus}`} aria-hidden="true" />
          {overallStatus === 'ok' ? 'ALL NOMINAL' : 'DEGRADED'}
        </span>
      </div>
    </motion.div>
  );
}
