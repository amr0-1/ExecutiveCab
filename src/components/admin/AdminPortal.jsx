// ═══════════════════════════════════════════════════════════════════════════
//  AdminPortal.jsx — Phase 3 Admin Dashboard
//
//  Layout:
//    ┌──────────────────┬────────────────────────────────┬──────────────┐
//    │  Smoked Glass    │  Tab bar: MAP | REVENUE | SURGE │  Active      │
//    │  Sidebar 280px   ├────────────────────────────────┤  Trips       │
//    │                  │  MAP tab:   GlobalFleetMap      │  Panel 340px │
//    │  · Brand mark    │  REVENUE:   RevenueMetrics      │  (map only)  │
//    │  · KPI strip     │  SURGE:     SurgeControlCenter  │              │
//    │  · DriverRoster  │                                 │              │
//    └──────────────────┴────────────────────────────────┴──────────────┘
//
//  State bridge:
//    selectedDriver  → DriverRoster click  → GlobalFleetMap.flyTo()
//    selectedTripIds → ActiveTripsPanel    → GlobalFleetMap route threads
//    activeTab       → tab bar switch      → main content view
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useCallback } from 'react';
import './AdminPortal.css';
import GlobalFleetMap       from './GlobalFleetMap';
import DriverRoster         from './DriverRoster';
import ActiveTripsPanel     from './ActiveTripsPanel';
import RevenueMetrics       from './RevenueMetrics';
import SurgeControlCenter   from './SurgeControlCenter';
import { GLOBAL_METRICS } from '../../utils/mockAdminData';

// ─── KPI tile component (keeps JSX clean) ────────────────────────────────
function KpiTile({ label, value, accent }) {
  return (
    <div className="admin-kpi-item">
      <span className="admin-kpi-item__label">{label}</span>
      <span className={`admin-kpi-item__value${accent ? ' admin-kpi-item__value--surge' : ''}`}>
        {value}
      </span>
    </div>
  );
}

// ─── Tab bar ──────────────────────────────────────────────────────────────
const TABS = [
  { id: 'map',     label: 'FLEET MAP',  icon: '◎' },
  { id: 'revenue', label: 'REVENUE',    icon: '▲' },
  { id: 'surge',   label: 'SURGE CTRL', icon: '⚡' },
];

function TabBar({ active, onChange }) {
  return (
    <nav className="admin-tab-bar" aria-label="Dashboard views">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={`admin-tab${active === tab.id ? ' admin-tab--active' : ''}`}
          onClick={() => onChange(tab.id)}
          aria-pressed={active === tab.id}
          aria-label={`Switch to ${tab.label}`}
        >
          <span className="admin-tab__icon" aria-hidden="true">{tab.icon}</span>
          <span className="admin-tab__label">{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}

// ─── Main component ───────────────────────────────────────────────────────
export default function AdminPortal() {
  const [selectedDriver,  setSelectedDriver]  = useState(null);
  const [selectedTripIds, setSelectedTripIds] = useState(new Set());
  const [activeTab,       setActiveTab]       = useState('map');

  // ── Driver roster handlers ────────────────────────────────────────────
  const handleDriverSelect = useCallback((driver) => {
    setSelectedDriver((prev) => (prev?.id === driver.id ? null : driver));
  }, []);

  // ── Active-trips panel handlers ───────────────────────────────────────

  // Toggle a trip's glowing route thread on/off
  const handleTripSelect = useCallback((tripId) => {
    setSelectedTripIds((prev) => {
      const next = new Set(prev);
      if (next.has(tripId)) next.delete(tripId);
      else                  next.add(tripId);
      return next;
    });
  }, []);

  // Force-cancel: in production this would call a backend API
  const handleForceCancel = useCallback((tripId) => {
    // eslint-disable-next-line no-console
    console.warn('[ADMIN] Force-cancel requested —', tripId);
  }, []);

  // Message driver: opens comms channel (future feature)
  const handleMessageDriver = useCallback((driverId) => {
    // eslint-disable-next-line no-console
    console.info('[ADMIN] Message driver —', driverId);
  }, []);

  // View Route: ensure the trip's thread is active then fly to it
  const handleViewRoute = useCallback((tripId) => {
    setSelectedTripIds((prev) => {
      const next = new Set(prev);
      next.add(tripId);
      return next;
    });
    // Switch back to map so the operator can see the route highlighted
    setActiveTab('map');
  }, []);

  return (
    <div className="admin-shell">

      {/* ── Smoked Glass Sidebar ─────────────────────────────────────── */}
      <aside className="admin-sidebar" aria-label="Admin navigation panel">

        {/* Brand mark */}
        <header className="admin-sidebar__header">
          <span className="admin-sidebar__wordmark" aria-label="Executive Ride">
            EXECUTIVE
          </span>
          <span className="admin-sidebar__sub">RIDE · COMMAND</span>
          <span className="admin-sidebar__rule" aria-hidden="true" />
        </header>

        {/* KPI strip — 4 live counters */}
        <div
          className="admin-kpi-strip"
          aria-label="Live platform metrics"
          role="region"
        >
          <KpiTile
            label="REVENUE"
            value={`₹${GLOBAL_METRICS.totalRevenue.toLocaleString('en-IN')}`}
          />
          <KpiTile
            label="ACTIVE RIDES"
            value={GLOBAL_METRICS.activeRides}
          />
          <KpiTile
            label="AVAILABLE"
            value={GLOBAL_METRICS.availableDrivers}
          />
          <KpiTile
            label="SURGE"
            value={`${GLOBAL_METRICS.currentSurgeMultiplier.toFixed(1)}×`}
            accent={GLOBAL_METRICS.currentSurgeMultiplier > 1.0}
          />
        </div>

        {/* Scrollable driver list */}
        <DriverRoster
          selectedDriverId={selectedDriver?.id ?? null}
          onDriverSelect={handleDriverSelect}
        />

      </aside>

      {/* ── Main content area ─────────────────────────────────────────── */}
      <div className="admin-main">

        {/* Tab bar */}
        <TabBar active={activeTab} onChange={setActiveTab} />

        {/* ── MAP tab ───────────────────────────────────────────────── */}
        <main
          className="admin-map-area"
          aria-label="Fleet map"
          hidden={activeTab !== 'map'}
          style={{ display: activeTab === 'map' ? undefined : 'none' }}
        >
          <GlobalFleetMap
            selectedDriver={selectedDriver}
            selectedTripIds={selectedTripIds}
          />
          <ActiveTripsPanel
            selectedTripIds={selectedTripIds}
            onTripSelect={handleTripSelect}
            onForceCancel={handleForceCancel}
            onMessageDriver={handleMessageDriver}
            onViewRoute={handleViewRoute}
          />
        </main>

        {/* ── REVENUE tab ───────────────────────────────────────────── */}
        {activeTab === 'revenue' && (
          <div className="admin-dashboard-view" aria-label="Revenue metrics">
            <RevenueMetrics />
          </div>
        )}

        {/* ── SURGE tab ─────────────────────────────────────────────── */}
        {activeTab === 'surge' && (
          <div className="admin-dashboard-view" aria-label="Surge control center">
            <SurgeControlCenter />
          </div>
        )}

      </div>

    </div>
  );
}
