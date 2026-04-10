// ═══════════════════════════════════════════════════════════════════════════
//  DriverRideArchive.jsx — Dense single-driver ride history data table
//
//  Now fetches from GET /api/admin/rides/archive via adminApi.
//  Deterministic mock generator (generateRideHistory) eradicated.
//
//  Columns:  Ride ID (#TRP-8912) | Passenger Name | Distance (14.2 km) |
//            Fare (₹4,500) | Date (2026-03-10) | Status
//
//  Features:
//    · Metallic date-range picker with machined surface styling
//    · Smoked Glass search bar
//    · JetBrains Mono for ALL numbers, dates, distances, currency (₹)
//    · Cormorant Garamond italic for passenger names
//    · Status badges with blinking dot for in-progress
//    · Pagination controls (Smoked Glass)
//    · Loading skeleton, error card, empty state
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import './DriverRideArchive.css';
import { getArchivedRides } from '../../api/adminApi';

// ─── SVG icons (inline, tiny) ────────────────────────────────────────────
function SearchIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
      <circle cx="7" cy="7" r="5" />
      <line x1="11" y1="11" x2="14.5" y2="14.5" />
    </svg>
  );
}

// ─── Status badge sub-component ──────────────────────────────────────────
function StatusBadge({ status }) {
  const labels = {
    completed: 'Completed',
    cancelled: 'Cancelled',
    'in_progress': 'In Progress',
    'in-progress': 'In Progress',
    pending: 'Pending',
    accepted: 'Accepted',
    arrived: 'Arrived',
  };
  // Normalize status for CSS class
  const cssStatus = (status || 'pending').replace(/_/g, '-');
  return (
    <span className={`dra__status dra__status--${cssStatus}`}>
      <span className="dra__status-dot" />
      {labels[status] ?? status}
    </span>
  );
}

// ─── Format date to YYYY-MM-DD ───────────────────────────────────────────
function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function fmtTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

// ─── Format trip ID into compact display form ─────────────────────────────
function formatTripId(id) {
  if (!id) return 'TRP-???';
  const short = String(id).slice(-4).toUpperCase();
  return `TRP-${short}`;
}

// ─── Main component ──────────────────────────────────────────────────────
export default function DriverRideArchive({
  driverId = null,
  driverName = 'All Drivers',
}) {
  const [rides, setRides] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // ── Fetch archived rides from API ──────────────────────────────────────
  const fetchData = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      setError(null);
      const params = { page, limit: 20 };
      if (driverId) params.driverId = driverId;
      const data = await getArchivedRides(params);
      setRides(data.rides ?? []);
      setPagination(data.pagination ?? { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load ride history');
    } finally {
      setLoading(false);
    }
  }, [driverId]);

  useEffect(() => {
    fetchData(1);
  }, [fetchData]);

  // ── Client-side filtering (search + date range on current page) ────────
  const filteredRides = useMemo(() => {
    let data = rides;

    // Date range filter
    if (dateFrom) {
      const from = new Date(dateFrom);
      from.setHours(0, 0, 0, 0);
      data = data.filter((r) => new Date(r.createdAt) >= from);
    }
    if (dateTo) {
      const to = new Date(dateTo);
      to.setHours(23, 59, 59, 999);
      data = data.filter((r) => new Date(r.createdAt) <= to);
    }

    // Search filter (ride ID or passenger name)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      data = data.filter(
        (r) =>
          String(r._id).toLowerCase().includes(q) ||
          (r.passenger?.name || '').toLowerCase().includes(q) ||
          (r.pickup_address || '').toLowerCase().includes(q) ||
          (r.dropoff_address || '').toLowerCase().includes(q),
      );
    }

    return data;
  }, [rides, dateFrom, dateTo, searchQuery]);

  // ── Summary calculations ───────────────────────────────────────────────
  const summary = useMemo(() => {
    const completed = filteredRides.filter((r) => r.status === 'completed');
    const totalFare = completed.reduce((s, r) => s + (r.final_fare || r.estimated_fare || 0), 0);
    const totalDist = completed.reduce((s, r) => s + (r.distance_meters || 0), 0);
    return {
      totalFare,
      totalDistKm: (totalDist / 1000).toFixed(1),
      completedCount: completed.length,
    };
  }, [filteredRides]);

  const handleSearch = useCallback((e) => setSearchQuery(e.target.value), []);
  const handleDateFrom = useCallback((e) => setDateFrom(e.target.value), []);
  const handleDateTo = useCallback((e) => setDateTo(e.target.value), []);
  const handlePageChange = useCallback((newPage) => fetchData(newPage), [fetchData]);

  // Driver initials
  const initials = driverName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('');

  return (
    <section className="dra" aria-label="Driver ride archive">

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="dra__header">
        <div className="dra__header-left">
          <span className="dra__eyebrow">DRIVER · RIDE ARCHIVE</span>
          <h2 className="dra__title">Trip History</h2>
        </div>
        <span className="dra__count">
          {loading ? '…' : `${pagination.total} trips`}
        </span>
      </div>

      {/* ── Driver identity band ────────────────────────────────────────── */}
      <div className="dra__driver-band">
        <span className="dra__driver-avatar" aria-hidden="true">{initials}</span>
        <div className="dra__driver-info">
          <span className="dra__driver-name">{driverName}</span>
          <span className="dra__driver-id">{driverId || 'ALL'}</span>
        </div>
      </div>

      {/* ── Toolbar: Date Range + Search ────────────────────────────────── */}
      <div className="dra__toolbar">
        {/* Metallic date-range picker */}
        <div className="dra__date-group">
          <span className="dra__date-label">From</span>
          <input
            type="date"
            className="dra__date-input"
            value={dateFrom}
            onChange={handleDateFrom}
            aria-label="Start date"
          />
          <span className="dra__date-separator">→</span>
          <span className="dra__date-label">To</span>
          <input
            type="date"
            className="dra__date-input"
            value={dateTo}
            onChange={handleDateTo}
            aria-label="End date"
          />
        </div>

        {/* Search bar */}
        <div className="dra__search-wrap">
          <SearchIcon className="dra__search-icon" />
          <input
            type="text"
            className="dra__search"
            placeholder="Search ride ID or passenger…"
            value={searchQuery}
            onChange={handleSearch}
            aria-label="Search rides"
          />
        </div>
      </div>

      {/* ── Loading state ──────────────────────────────────────────────── */}
      {loading && rides.length === 0 && (
        <div style={{ padding: '40px 28px', textAlign: 'center' }}>
          <span style={{
            fontFamily: "'JetBrains Mono', monospace", fontSize: 10,
            letterSpacing: '0.12em', color: 'rgba(200,191,176,0.30)',
          }}>
            Loading ride history…
          </span>
        </div>
      )}

      {/* ── Error state ────────────────────────────────────────────────── */}
      {!loading && error && rides.length === 0 && (
        <div style={{ padding: '40px 28px', textAlign: 'center' }} role="alert">
          <span style={{ fontSize: 20, display: 'block', marginBottom: 8, color: 'rgba(255,100,100,0.7)' }}>⚠</span>
          <span style={{
            fontFamily: "'JetBrains Mono', monospace", fontSize: 10,
            color: 'rgba(255,100,100,0.6)',
          }}>{error}</span>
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
      )}

      {/* ── Data Table ──────────────────────────────────────────────────── */}
      {!loading && !error && (
        <div className="dra__table-wrap">
          <table className="dra__table" role="grid">
            <colgroup>
              <col className="dra__col-id" />
              <col className="dra__col-passenger" />
              <col className="dra__col-distance" />
              <col className="dra__col-fare" />
              <col className="dra__col-date" />
              <col className="dra__col-status" />
            </colgroup>

            <thead className="dra__thead">
              <tr>
                <th className="dra__th" scope="col">Ride ID</th>
                <th className="dra__th" scope="col">Passenger</th>
                <th className="dra__th dra__th--distance" scope="col">Distance</th>
                <th className="dra__th dra__th--fare" scope="col">Fare</th>
                <th className="dra__th" scope="col">Date</th>
                <th className="dra__th dra__th--status" scope="col">Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredRides.length === 0 && (
                <tr>
                  <td colSpan={6} className="dra__empty">
                    No rides match the current filters
                  </td>
                </tr>
              )}

              {filteredRides.map((ride, idx) => {
                const fare = ride.final_fare || ride.estimated_fare || 0;
                const distKm = ((ride.distance_meters || 0) / 1000).toFixed(1);
                const passengerName = ride.passenger?.name || '—';

                return (
                  <motion.tr
                    key={ride._id || idx}
                    className="dra__row"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.15, delay: idx * 0.01 }}
                  >
                    {/* Ride ID */}
                    <td className="dra__td">
                      <span className="dra__ride-id">
                        <span className="dra__ride-id-hash">#</span>{formatTripId(ride._id)}
                      </span>
                    </td>

                    {/* Passenger Name */}
                    <td className="dra__td">
                      <span className="dra__passenger">{passengerName}</span>
                    </td>

                    {/* Distance */}
                    <td className="dra__td">
                      <span className="dra__distance">
                        {distKm}
                        <span className="dra__distance-unit"> km</span>
                      </span>
                    </td>

                    {/* Fare */}
                    <td className="dra__td">
                      <span className="dra__fare">
                        <span className="dra__fare-symbol">₹</span>
                        {fare.toLocaleString('en-IN')}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="dra__td">
                      <span className="dra__date">{fmtDate(ride.createdAt)}</span>
                      <span className="dra__time">{fmtTime(ride.createdAt)}</span>
                    </td>

                    {/* Status badge */}
                    <td className="dra__td" style={{ textAlign: 'center' }}>
                      <StatusBadge status={ride.status} />
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Pagination Controls ───────────────────────────────────────────── */}
      {pagination.pages > 1 && (
        <div className="dra__pagination">
          <button
            className="dra__page-btn"
            disabled={!pagination.hasPrev}
            onClick={() => handlePageChange(pagination.page - 1)}
          >
            ← Prev
          </button>
          <span className="dra__page-info">
            Page <strong>{pagination.page}</strong> of <strong>{pagination.pages}</strong>
          </span>
          <button
            className="dra__page-btn"
            disabled={!pagination.hasNext}
            onClick={() => handlePageChange(pagination.page + 1)}
          >
            Next →
          </button>
        </div>
      )}

      {/* ── Footer Summary ──────────────────────────────────────────────── */}
      <div className="dra__footer">
        <span className="dra__footer-stat">
          Showing <strong>{filteredRides.length}</strong> of {pagination.total} trips
          &nbsp;·&nbsp; <strong>{summary.completedCount}</strong> completed
        </span>
        <span className="dra__footer-earnings">
          Total Distance: <span className="dra__footer-earnings-value">{summary.totalDistKm} km</span>
          &nbsp;&nbsp;·&nbsp;&nbsp;
          Total Earned: <span className="dra__footer-earnings-value">₹{summary.totalFare.toLocaleString('en-IN')}</span>
        </span>
      </div>
    </section>
  );
}
