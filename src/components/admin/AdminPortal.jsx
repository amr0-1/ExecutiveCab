// ═══════════════════════════════════════════════════════════════════════════
//  AdminPortal.jsx — Phase 3 Admin Dashboard · Command Center Edition
//
//  Layout:
//    ┌──────────────────┬─────────────────────────────────────────────────┐
//    │  Smoked Glass    │  Sector Tab Bar (10 tabs, grouped by sector)   │
//    │  Sidebar 280px   ├─────────────────────────────────────────────────┤
//    │                  │  Main content — swaps per active tab           │
//    │  · Brand mark    │                                                │
//    │  · KPI strip     │  MAP:          GlobalFleetMap + ActiveTrips    │
//    │  · Contextual    │  DISPATCH:     ActiveTripsPanel (standalone)   │
//    │    Panel         │  DRIVERS:      FleetLedger                     │
//    │  · Admin Footer  │  VERIFICATION: VerificationQueue              │
//    │                  │  VEHICLES:     FleetAssetsLedger + Dossier     │
//    │                  │  SURGE:        SurgeControlCenter              │
//    │                  │  REVENUE:      RevenueMetrics + EarningsLedger │
//    │                  │  RISK:         RiskFlagsPanel                  │
//    │                  │  COMPLAINTS:   QA_IncidentBoard                │
//    │                  │  LOGS:         AdminActivityLog                │
//    └──────────────────┴─────────────────────────────────────────────────┘
//
//  Sidebar contextually swaps its scrollable panel based on activeTab:
//    default (map, dispatch, drivers) → DriverRoster
//    vehicles                         → DriverRoster (cross-ref)
//    other tabs                       → KPI strip only (no roster)
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Map, Radio, Users, ShieldCheck, Car, Zap,
  DollarSign, AlertTriangle, MessageSquareWarning,
  ScrollText, LogOut,
} from 'lucide-react';
import './AdminPortal.css';

import GlobalFleetMap       from './GlobalFleetMap';
import DriverRoster         from './DriverRoster';
import ActiveTripsPanel     from './ActiveTripsPanel';
import RevenueMetrics       from './RevenueMetrics';
import SurgeControlCenter   from './SurgeControlCenter';
import FleetAssetsLedger    from './FleetAssetsLedger';
import DriverDossier        from './DriverDossier';
import FleetLedger          from './FleetLedger';
import VerificationQueue    from './VerificationQueue';
import RiskFlagsPanel       from './RiskFlagsPanel';
import QA_IncidentBoard     from './QA_IncidentBoard';
import AdminActivityLog     from './AdminActivityLog';
import EarningsLedger       from './EarningsLedger';
import { getRevenueMetrics } from '../../api/adminApi';
import { logout }           from '../../utils/logout';

// ─── KPI tile (keeps JSX compact) ─────────────────────────────────────────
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

// ─── Sector-grouped tab configuration ─────────────────────────────────────
function getTabSectors(pendingCount) {
  return [
    {
      sector: 'OPERATIONS',
      tabs: [
        { id: 'map',      label: 'GOD-EYE MAP',       Icon: Map },
        { id: 'dispatch', label: 'ACTIVE DISPATCH',    Icon: Radio },
      ],
    },
    {
      sector: 'FLEET VAULT',
      tabs: [
        { id: 'drivers',      label: 'DRIVER LEDGER',       Icon: Users },
        { id: 'verification', label: 'VERIFICATION QUEUE',  Icon: ShieldCheck, badge: pendingCount > 0 ? pendingCount : null },
        { id: 'vehicles',     label: 'VEHICLE ASSETS',      Icon: Car },
      ],
    },
    {
      sector: 'FINANCIALS',
      tabs: [
        { id: 'surge',   label: 'SURGE CONTROL',    Icon: Zap },
        { id: 'revenue', label: 'REVENUE & EARNINGS', Icon: DollarSign },
      ],
    },
    {
      sector: 'SECURITY & QA',
      tabs: [
        { id: 'risk',       label: 'RISK & FRAUD',     Icon: AlertTriangle },
        { id: 'complaints', label: 'COMPLAINTS',       Icon: MessageSquareWarning },
        { id: 'logs',       label: 'ACTIVITY LOGS',    Icon: ScrollText },
      ],
    },
  ];
}

// ─── Tab bar component ────────────────────────────────────────────────────
function SectorTabBar({ active, onChange, pendingCount }) {
  const tabSectors = getTabSectors(pendingCount);
  return (
    <nav className="admin-tab-bar" aria-label="Command Center navigation">
      {tabSectors.map((sector) => (
        <div className="admin-tab-sector" key={sector.sector}>
          <span className="admin-tab-sector__label">{sector.sector}</span>
          <div className="admin-tab-sector__tabs">
            {sector.tabs.map((tab) => {
              const isActive = active === tab.id;
              return (
                <motion.button
                  key={tab.id}
                  type="button"
                  className={`admin-tab${isActive ? ' admin-tab--active' : ''}`}
                  onClick={() => onChange(tab.id)}
                  aria-pressed={isActive}
                  aria-label={`Switch to ${tab.label}`}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                >
                  <tab.Icon className="admin-tab__icon-svg" size={13} strokeWidth={2} />
                  <span className="admin-tab__label">{tab.label}</span>
                  {tab.badge != null && (
                    <span className="admin-tab__badge">[ {tab.badge} ]</span>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

// ─── Framer transition preset ─────────────────────────────────────────────
const viewTransition = { duration: 0.5, ease: [0.22, 1, 0.36, 1] };

// ─── Main component ──────────────────────────────────────────────────────
export default function AdminPortal() {
  const navigate = useNavigate();
  const [selectedDriver,  setSelectedDriver]  = useState(null);
  const [selectedTripIds, setSelectedTripIds] = useState(new Set());
  const [activeTab,       setActiveTab]       = useState('map');
  const [dossierDriver,   setDossierDriver]   = useState(null);
  const [pendingCount,    setPendingCount]    = useState(0);

  // ── Live KPI metrics (replaces GLOBAL_METRICS mock) ────────────────────
  const [metrics, setMetrics] = useState({
    totalRevenue: 0,
    activeRides: 0,
    availableDrivers: 0,
    currentSurgeMultiplier: 1.0,
  });
  const [metricsLoading, setMetricsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadMetrics() {
      try {
        const data = await getRevenueMetrics();
        if (!cancelled) {
          setMetrics(data.metrics);
          setMetricsLoading(false);
        }
      } catch {
        if (!cancelled) setMetricsLoading(false);
      }
    }
    loadMetrics();
    // Refresh KPIs every 30 seconds
    const interval = setInterval(loadMetrics, 30000);
    return () => { cancelled = true; clearInterval(interval); };
  }, []);

  // ── Driver roster handlers ──────────────────────────────────────────────
  const handleDriverSelect = useCallback((driver) => {
    setSelectedDriver((prev) => (prev?.id === driver.id ? null : driver));
  }, []);

  // ── Active-trips panel handlers ─────────────────────────────────────────
  const handleTripSelect = useCallback((tripId) => {
    setSelectedTripIds((prev) => {
      const next = new Set(prev);
      if (next.has(tripId)) next.delete(tripId);
      else                  next.add(tripId);
      return next;
    });
  }, []);

  const handleForceCancel = useCallback((tripId) => {
    // eslint-disable-next-line no-console
    console.warn('[ADMIN] Force-cancel requested —', tripId);
  }, []);

  const handleMessageDriver = useCallback((driverId) => {
    // eslint-disable-next-line no-console
    console.info('[ADMIN] Message driver —', driverId);
  }, []);

  const handleViewRoute = useCallback((tripId) => {
    setSelectedTripIds((prev) => {
      const next = new Set(prev);
      next.add(tripId);
      return next;
    });
    setActiveTab('map');
  }, []);

  // ── Fleet ledger — dossier panel ────────────────────────────────────────
  const handleDossierOpen = useCallback((asset) => {
    setDossierDriver((prev) => (prev?.id === asset.id ? null : asset));
  }, []);

  const handleDossierClose = useCallback(() => {
    setDossierDriver(null);
  }, []);

  // ── Determine whether sidebar shows DriverRoster ────────────────────────
  const showRoster = ['map', 'dispatch', 'drivers', 'vehicles', 'verification'].includes(activeTab);

  return (
    <motion.div
      className="admin-shell"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >

      {/* ── Smoked Glass Sidebar ───────────────────────────────────────── */}
      <aside className="admin-sidebar" aria-label="Admin navigation panel">

        {/* ── Brand mark — COMMAND CENTER ────────────────────────────── */}
        <header className="admin-sidebar__header">
          <span className="admin-sidebar__wordmark" aria-label="Command Center">
            COMMAND CENTER
          </span>
          <div className="admin-sidebar__status-row">
            <span className="admin-sidebar__status-dot" aria-hidden="true" />
            <span className="admin-sidebar__status-text">SYSTEM ONLINE</span>
          </div>
          <span className="admin-sidebar__rule" aria-hidden="true" />
        </header>

        {/* ── KPI strip — 4 live counters (seeded from API) ──────────── */}
        <div
          className="admin-kpi-strip"
          aria-label="Live platform metrics"
          role="region"
        >
          <KpiTile
            label="REVENUE"
            value={metricsLoading ? '…' : `₹${metrics.totalRevenue.toLocaleString('en-IN')}`}
          />
          <KpiTile
            label="ACTIVE RIDES"
            value={metricsLoading ? '…' : metrics.activeRides}
          />
          <KpiTile
            label="AVAILABLE"
            value={metricsLoading ? '…' : metrics.availableDrivers}
          />
          <KpiTile
            label="SURGE"
            value={metricsLoading ? '…' : `${metrics.currentSurgeMultiplier.toFixed(1)}×`}
            accent={metrics.currentSurgeMultiplier > 1.0}
          />
        </div>

        {/* ── Contextual sidebar panel ────────────────────────────────── */}
        <AnimatePresence mode="wait">
          {showRoster ? (
            <motion.div
              key="roster-panel"
              className="admin-sidebar__panel"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.3 }}
            >
              <DriverRoster
                selectedDriverId={selectedDriver?.id ?? null}
                onDriverSelect={handleDriverSelect}
              />
            </motion.div>
          ) : (
            <motion.div
              key="info-panel"
              className="admin-sidebar__panel admin-sidebar__info-panel"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.3 }}
            >
              <div className="admin-sidebar__info-content">
                <span className="admin-sidebar__info-icon" aria-hidden="true">
                  {activeTab === 'surge'      && <Zap size={28} strokeWidth={1.5} />}
                  {activeTab === 'revenue'     && <DollarSign size={28} strokeWidth={1.5} />}
                  {activeTab === 'risk'        && <AlertTriangle size={28} strokeWidth={1.5} />}
                  {activeTab === 'complaints'  && <MessageSquareWarning size={28} strokeWidth={1.5} />}
                  {activeTab === 'logs'        && <ScrollText size={28} strokeWidth={1.5} />}
                </span>
                <span className="admin-sidebar__info-label">
                  {activeTab === 'surge'      && 'SURGE CONTROL ENGINE'}
                  {activeTab === 'revenue'    && 'REVENUE & EARNINGS'}
                  {activeTab === 'risk'       && 'RISK & FRAUD FLAGS'}
                  {activeTab === 'complaints' && 'COMPLAINTS BOARD'}
                  {activeTab === 'logs'       && 'ACTIVITY LOGS'}
                </span>
                <span className="admin-sidebar__info-desc">
                  Module active in main viewport.
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Admin profile footer ────────────────────────────────────── */}
        <footer className="admin-sidebar__footer">
          <div className="admin-sidebar__footer-info">
            <span className="admin-sidebar__admin-name">Aamir Khan</span>
            <span className="admin-sidebar__admin-role">[SUPER_ADMIN]</span>
          </div>
          <motion.button
            className="admin-sidebar__logout-btn"
            type="button"
            aria-label="Log out"
            onClick={() => logout()}
            whileHover={{ scale: 1.12 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
          >
            <LogOut size={16} strokeWidth={2} />
          </motion.button>
        </footer>

      </aside>

      {/* ── Main content area ──────────────────────────────────────────── */}
      <div className="admin-main">

        {/* ── Sector Tab Bar ──────────────────────────────────────────── */}
        <SectorTabBar active={activeTab} onChange={setActiveTab} pendingCount={pendingCount} />

        {/* ── MAP tab — permanent DOM (hidden when inactive) ──────────── */}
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

        {/* ── All other tabs — AnimatePresence swap ───────────────────── */}
        <AnimatePresence mode="wait">

          {/* DISPATCH — standalone ActiveTripsPanel */}
          {activeTab === 'dispatch' && (
            <motion.div
              key="dispatch"
              className="admin-dashboard-view"
              aria-label="Active dispatch"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={viewTransition}
            >
              <ActiveTripsPanel
                selectedTripIds={selectedTripIds}
                onTripSelect={handleTripSelect}
                onForceCancel={handleForceCancel}
                onMessageDriver={handleMessageDriver}
                onViewRoute={handleViewRoute}
              />
            </motion.div>
          )}

          {/* DRIVERS — FleetLedger */}
          {activeTab === 'drivers' && (
            <motion.div
              key="drivers"
              className="admin-dashboard-view"
              aria-label="Driver ledger"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={viewTransition}
            >
              <FleetLedger />
            </motion.div>
          )}

          {/* VERIFICATION QUEUE */}
          {activeTab === 'verification' && (
            <motion.div
              key="verification"
              className="admin-dashboard-view"
              aria-label="Verification queue"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={viewTransition}
            >
              <VerificationQueue onCountChange={setPendingCount} />
            </motion.div>
          )}

          {/* VEHICLES — FleetAssetsLedger + DriverDossier */}
          {activeTab === 'vehicles' && (
            <motion.div
              key="vehicles"
              className="admin-fleet-area"
              aria-label="Vehicle assets"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={viewTransition}
              style={{ display: 'flex', flex: 1, overflow: 'hidden' }}
            >
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <FleetAssetsLedger onRowClick={handleDossierOpen} />
              </div>
              <DriverDossier
                driver={dossierDriver}
                onClose={handleDossierClose}
              />
            </motion.div>
          )}

          {/* SURGE CONTROL */}
          {activeTab === 'surge' && (
            <motion.div
              key="surge"
              className="admin-dashboard-view"
              aria-label="Surge control center"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={viewTransition}
            >
              <SurgeControlCenter />
            </motion.div>
          )}

          {/* REVENUE & EARNINGS */}
          {activeTab === 'revenue' && (
            <motion.div
              key="revenue"
              className="admin-dashboard-view"
              aria-label="Revenue and earnings"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={viewTransition}
            >
              <RevenueMetrics />
              <EarningsLedger />
            </motion.div>
          )}

          {/* RISK & FRAUD FLAGS */}
          {activeTab === 'risk' && (
            <motion.div
              key="risk"
              className="admin-dashboard-view"
              aria-label="Risk and fraud flags"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={viewTransition}
            >
              <RiskFlagsPanel />
            </motion.div>
          )}

          {/* COMPLAINTS BOARD */}
          {activeTab === 'complaints' && (
            <motion.div
              key="complaints"
              className="admin-dashboard-view"
              aria-label="Complaints board"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={viewTransition}
            >
              <QA_IncidentBoard />
            </motion.div>
          )}

          {/* ACTIVITY LOGS */}
          {activeTab === 'logs' && (
            <motion.div
              key="logs"
              className="admin-dashboard-view"
              aria-label="Activity logs"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={viewTransition}
            >
              <AdminActivityLog />
            </motion.div>
          )}

        </AnimatePresence>

      </div>

    </motion.div>
  );
}
