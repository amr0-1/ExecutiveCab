/* ─────────────────────────────────────────────────────
   DriverRoster
   Admin-only: Live driver roster from API
   Premium Executive Ride-Booking · Vantablack / Metal
   ───────────────────────────────────────────────────── */
import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Users, Loader } from 'lucide-react';
import './DriverRoster.css';

const TOKEN_KEY = 'executive_token';
const API_BASE = import.meta.env.VITE_API_URL || '';
const MONO = { fontFamily: "'JetBrains Mono', monospace" };

function authHeaders() {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function mapDriverToRoster(driver) {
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
    location: driver.current_location?.coordinates || null,
    tier: veh.tier || 'Economy',
    rating: driver.driver_profile?.average_rating ?? 5.0,
    totalTrips: driver.driver_profile?.total_trips ?? 0,
  };
}

const STATUS_BADGE = {
  idle:     { label: 'Idle', cls: 'dr-badge--idle' },
  'on-trip': { label: 'On Trip', cls: 'dr-badge--ontrip' },
  busy:     { label: 'Busy', cls: 'dr-badge--busy' },
  offline:  { label: 'Offline', cls: 'dr-badge--offline' },
};

export default function DriverRoster() {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchDrivers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/admin/drivers`, {
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to fetch drivers');
      setDrivers((json.drivers || []).map(mapDriverToRoster));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDrivers();
  }, [fetchDrivers]);

  const filtered = useMemo(() => {
    let list = drivers;
    if (statusFilter !== 'all') {
      list = list.filter((d) => d.status === statusFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.vehicleModel.toLowerCase().includes(q) ||
          d.licensePlate.toLowerCase().includes(q)
      );
    }
    return list;
  }, [drivers, search, statusFilter]);

  const counts = useMemo(() => {
    const c = { all: drivers.length, idle: 0, 'on-trip': 0, busy: 0, offline: 0 };
    drivers.forEach((d) => { c[d.status] = (c[d.status] || 0) + 1; });
    return c;
  }, [drivers]);

  if (loading) {
    return (
      <div className="dr dr--loading">
        <Loader size={24} className="dr__spinner" />
        <span>Loading driver roster…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dr dr--error">
        <span>{error}</span>
        <button onClick={fetchDrivers} className="dr__retry-btn">Retry</button>
      </div>
    );
  }

  return (
    <motion.section
      className="dr"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      {/* Header */}
      <div className="dr__header">
        <div className="dr__header-left">
          <Users size={18} style={{ color: '#c8bfb0' }} />
          <h3 className="dr__heading">Driver Roster</h3>
          <span className="dr__count" style={MONO}>{drivers.length}</span>
        </div>
        <div className="dr__search-wrap">
          <Search size={14} />
          <input
            className="dr__search"
            placeholder="Search drivers…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Status filter tabs */}
      <div className="dr__filters">
        {['all', 'idle', 'on-trip', 'offline'].map((key) => (
          <button
            key={key}
            className={`dr__filter-btn ${statusFilter === key ? 'dr__filter-btn--active' : ''}`}
            onClick={() => setStatusFilter(key)}
          >
            {key === 'all' ? 'All' : key === 'on-trip' ? 'On Trip' : key.charAt(0).toUpperCase() + key.slice(1)}
            <span className="dr__filter-count" style={MONO}>{counts[key] || 0}</span>
          </button>
        ))}
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="dr__empty">No drivers found.</div>
      ) : (
        <div className="dr__table-wrap">
          <table className="dr__table">
            <thead>
              <tr>
                <th>Driver</th>
                <th>Vehicle</th>
                <th>Plate</th>
                <th>Tier</th>
                <th>Rating</th>
                <th>Trips</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {filtered.map((d) => {
                  const badge = STATUS_BADGE[d.status] || STATUS_BADGE.offline;
                  return (
                    <motion.tr
                      key={d.id}
                      className="dr__row"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ type: 'spring', damping: 24, stiffness: 130 }}
                      whileHover={{ x: 2 }}
                    >
                      <td>
                        <div className="dr__driver-cell">
                          <div className="dr__avatar">{d.name.charAt(0)}</div>
                          <span>{d.name}</span>
                        </div>
                      </td>
                      <td>{d.vehicleModel}</td>
                      <td style={MONO}>{d.licensePlate}</td>
                      <td><span className="dr__tier-badge">{d.tier}</span></td>
                      <td style={MONO}>{d.rating.toFixed(1)}</td>
                      <td style={MONO}>{d.totalTrips}</td>
                      <td>
                        <span className={`dr-badge ${badge.cls}`}>
                          <span className={`dr-badge__dot dr-badge__dot--${d.status}`} />
                          {badge.label}
                        </span>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}
    </motion.section>
  );
}
