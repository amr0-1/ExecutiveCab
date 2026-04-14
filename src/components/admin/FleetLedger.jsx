// ═══════════════════════════════════════════════════════════════════════════
//  FleetLedger.jsx — Full-width dark-themed data table for fleet overview
//
//  Columns:  Driver Name (sans-serif) | Vehicle Type | Total Rides (mono) |
//            Status (LiveStatusPill) | Actions
//
//  Features:
//    · Smoked Glass search bar with metallic-border focus state
//    · Framer Motion dropdown filter with heavy spring physics
//    · LiveStatusPill integration for real-time status indicators
//    · JetBrains Mono for IDs, ride counts, timestamps
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import LiveStatusPill from './LiveStatusPills';
import './FleetLedger.css';

const TOKEN_KEY = 'executive_token';
const API_BASE = import.meta.env.VITE_API_URL || '';

function authHeaders() {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function mapDriverToFleet(driver) {
  const veh = driver.driver_profile?.vehicle || {};
  const isOnline = driver.driver_profile?.is_online || false;
  const isAvailable = driver.driver_profile?.is_available || false;
  const hasActiveRide = driver.active_ride != null;

  let status = 'offline';
  if (isOnline && hasActiveRide) status = 'on-trip';
  else if (isOnline && isAvailable) status = 'idle';
  else if (isOnline) status = 'busy';

  return {
    id: driver._id,
    name: driver.name,
    vehicleModel: veh.make && veh.model ? `${veh.make} ${veh.model}` : veh.model || 'Vehicle Pending',
    licensePlate: veh.license_plate || 'N/A',
    status,
    totalRides: driver.driver_profile?.total_trips ?? 0,
  };
}

// ─── Filter options ──────────────────────────────────────────────────────
const FILTER_OPTIONS = [
  { key: 'all',       label: 'All Drivers' },
  { key: 'idle',      label: 'Online'      },
  { key: 'on-trip',   label: 'On Trip'     },
  { key: 'offline',   label: 'Offline'     },
  { key: 'suspended', label: 'Suspended'   },
];

// ─── Dropdown spring animation (heavy physics) ───────────────────────────
const DROPDOWN_VARIANTS = {
  hidden: {
    opacity: 0,
    scaleY: 0.6,
    y: -8,
    transition: { duration: 0.15, ease: [0.22, 1, 0.36, 1] },
  },
  visible: {
    opacity: 1,
    scaleY: 1,
    y: 0,
    transition: {
      type: 'spring',
      stiffness: 420,
      damping: 26,
      mass: 0.85,
      restDelta: 0.001,
    },
  },
  exit: {
    opacity: 0,
    scaleY: 0.7,
    y: -6,
    transition: { duration: 0.14, ease: [0.22, 1, 0.36, 1] },
  },
};

// ─── SVG icons (inline, tiny) ────────────────────────────────────────────
function SearchIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
      <circle cx="7" cy="7" r="5" />
      <line x1="11" y1="11" x2="14.5" y2="14.5" />
    </svg>
  );
}

function ChevronIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="2,3.5 5,6.5 8,3.5" />
    </svg>
  );
}

// ─── Driver avatar (initials) ────────────────────────────────────────────
function DriverAvatar({ name }) {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('');
  return (
    <span className="fld__driver-avatar" aria-hidden="true">
      {initials}
    </span>
  );
}

// ─── Main component ──────────────────────────────────────────────────────
export default function FleetLedger({ onDriverSelect }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [fleetData, setFleetData] = useState([]);
  const [loading, setLoading] = useState(true);
  const filterRef = useRef(null);

  // Fetch drivers from API
  useEffect(() => {
    async function fetchDrivers() {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/api/admin/drivers`, {
          headers: authHeaders(),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          setFleetData((json.drivers || []).map(mapDriverToFleet));
        }
      } catch (err) {
        console.error('[FleetLedger] Fetch error:', err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchDrivers();
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e) {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setFilterOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // ── Filtered + searched data ───────────────────────────────────────────
  const filteredData = useMemo(() => {
    let data = fleetData;

    // Status filter
    if (activeFilter !== 'all') {
      data = data.filter((d) => d.status === activeFilter);
    }

    // Search filter (name or vehicle)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      data = data.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.vehicleModel.toLowerCase().includes(q) ||
          d.id.toLowerCase().includes(q),
      );
    }

    return data;
  }, [activeFilter, searchQuery, fleetData]);

  // ── Status counts for footer ───────────────────────────────────────────
  const statusCounts = useMemo(() => {
    const counts = { idle: 0, 'on-trip': 0, offline: 0, suspended: 0 };
    fleetData.forEach((d) => {
      if (counts[d.status] !== undefined) counts[d.status]++;
    });
    return counts;
  }, [fleetData]);

  // ── Handlers ───────────────────────────────────────────────────────────
  const handleSearch = useCallback((e) => setSearchQuery(e.target.value), []);

  const handleFilterSelect = useCallback((key) => {
    setActiveFilter(key);
    setFilterOpen(false);
  }, []);

  const handleView = useCallback(
    (driver) => {
      if (onDriverSelect) onDriverSelect(driver);
    },
    [onDriverSelect],
  );

  const handleSuspend = useCallback((driver) => {
    console.warn('[FLEET-LEDGER] Suspend action:', driver.id, driver.name);
  }, []);

  const currentFilterLabel =
    FILTER_OPTIONS.find((o) => o.key === activeFilter)?.label ?? 'All Drivers';

  return (
    <section className="fld" aria-label="Fleet ledger">

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="fld__header">
        <div className="fld__header-left">
          <span className="fld__eyebrow">FLEET · OVERVIEW</span>
          <h2 className="fld__title">Fleet Ledger</h2>
        </div>
        <span className="fld__count">{fleetData.length} drivers</span>
      </div>

      {/* ── Toolbar: Search + Filter ────────────────────────────────────── */}
      <div className="fld__toolbar">

        {/* Smoked Glass Search Bar */}
        <div className="fld__search-wrap">
          <SearchIcon className="fld__search-icon" />
          <input
            type="text"
            className="fld__search"
            placeholder="Search by name, vehicle, or ID…"
            value={searchQuery}
            onChange={handleSearch}
            aria-label="Search fleet drivers"
          />
        </div>

        {/* Filter Dropdown */}
        <div className="fld__filter-wrap" ref={filterRef}>
          <button
            type="button"
            className="fld__filter-btn"
            onClick={() => setFilterOpen((v) => !v)}
            aria-haspopup="listbox"
            aria-expanded={filterOpen}
          >
            {currentFilterLabel}
            <ChevronIcon
              className={`fld__filter-chevron${filterOpen ? ' fld__filter-chevron--open' : ''}`}
            />
          </button>

          <AnimatePresence>
            {filterOpen && (
              <motion.div
                className="fld__filter-menu"
                role="listbox"
                aria-label="Filter by status"
                variants={DROPDOWN_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
                style={{ transformOrigin: 'top right' }}
              >
                {FILTER_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    role="option"
                    aria-selected={activeFilter === opt.key}
                    className={`fld__filter-option${activeFilter === opt.key ? ' fld__filter-option--active' : ''}`}
                    onClick={() => handleFilterSelect(opt.key)}
                  >
                    {opt.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Data Table ──────────────────────────────────────────────────── */}
      <div className="fld__table-wrap">
        <table className="fld__table" role="grid">
          <colgroup>
            <col className="fld__col-name" />
            <col className="fld__col-vehicle" />
            <col className="fld__col-rides" />
            <col className="fld__col-status" />
            <col className="fld__col-actions" />
          </colgroup>

          <thead className="fld__thead">
            <tr>
              <th className="fld__th" scope="col">Driver</th>
              <th className="fld__th" scope="col">Vehicle Type</th>
              <th className="fld__th fld__th--rides" scope="col">Total Rides</th>
              <th className="fld__th" scope="col">Status</th>
              <th className="fld__th fld__th--actions" scope="col">Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredData.length === 0 && (
              <tr>
                <td colSpan={5} className="fld__empty">
                  No drivers match the current filter
                </td>
              </tr>
            )}

            {filteredData.map((driver) => (
              <tr key={driver.id} className="fld__row">

                {/* Driver Name (Sans-serif) */}
                <td className="fld__td">
                  <div className="fld__driver-cell">
                    <DriverAvatar name={driver.name} />
                    <div>
                      <span className="fld__driver-name">{driver.name}</span>
                      <span className="fld__driver-id">{driver.id}</span>
                    </div>
                  </div>
                </td>

                {/* Vehicle Type */}
                <td className="fld__td">
                  <span className="fld__vehicle">{driver.vehicleModel}</span>
                </td>

                {/* Total Rides (Monospace) */}
                <td className="fld__td">
                  <span className="fld__rides">{driver.totalRides.toLocaleString()}</span>
                </td>

                {/* Status (LiveStatusPill) */}
                <td className="fld__td">
                  <LiveStatusPill status={driver.status} />
                </td>

                {/* Actions */}
                <td className="fld__td">
                  <div className="fld__actions">
                    <motion.button
                      type="button"
                      className="fld__action-btn fld__action-btn--view"
                      onClick={() => handleView(driver)}
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.96 }}
                      aria-label={`View ${driver.name}`}
                    >
                      View
                    </motion.button>
                    <motion.button
                      type="button"
                      className="fld__action-btn fld__action-btn--suspend"
                      onClick={() => handleSuspend(driver)}
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.96 }}
                      aria-label={`Suspend ${driver.name}`}
                    >
                      Suspend
                    </motion.button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Footer Stats ────────────────────────────────────────────────── */}
      <div className="fld__footer">
        <span className="fld__footer-stat">
          Showing <strong>{filteredData.length}</strong> of {fleetData.length}
        </span>
        <span className="fld__footer-stat">
          <strong>{statusCounts.idle}</strong> Online &nbsp;·&nbsp;
          <strong>{statusCounts['on-trip']}</strong> On Trip &nbsp;·&nbsp;
          <strong>{statusCounts.offline}</strong> Offline
        </span>
      </div>
    </section>
  );
}
