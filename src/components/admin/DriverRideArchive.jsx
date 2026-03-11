// ═══════════════════════════════════════════════════════════════════════════
//  DriverRideArchive.jsx — Dense single-driver ride history data table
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
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import './DriverRideArchive.css';

// ─── Deterministic mock ride data for a single driver ─────────────────────
const PASSENGER_NAMES = [
  'Ananya Sharma', 'Rohan Mehta', 'Priya Kapoor', 'Vikram Singh',
  'Neha Gupta', 'Arjun Reddy', 'Simran Kaur', 'Aditya Verma',
  'Kavita Nair', 'Rahul Joshi', 'Meera Patel', 'Siddharth Das',
  'Pooja Iyer', 'Karan Malhotra', 'Divya Rao', 'Amit Bhatt',
  'Ritu Saxena', 'Manish Tiwari', 'Swati Kulkarni', 'Deepak Chauhan',
];

const STATUSES = ['completed', 'completed', 'completed', 'completed',
  'completed', 'completed', 'cancelled', 'in-progress'];

function seedHash(str, salt = 0) {
  let h = salt;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function generateRideHistory(driverId, count = 42) {
  const rides = [];
  const baseDate = new Date('2026-03-10T18:30:00');

  for (let i = 0; i < count; i++) {
    const hash = seedHash(driverId, i * 7919);
    const tripNum = 8912 + i;
    const distKm = (2.5 + (hash % 350) / 10).toFixed(1);
    const fare = Math.round(120 + (hash % 6800));
    const daysAgo = Math.floor(i * 0.8);
    const date = new Date(baseDate);
    date.setDate(date.getDate() - daysAgo);
    date.setHours(6 + (hash % 16), hash % 60, 0);
    const passenger = PASSENGER_NAMES[hash % PASSENGER_NAMES.length];
    const status = STATUSES[hash % STATUSES.length];

    rides.push({
      id: `TRP-${tripNum}`,
      passenger,
      distanceKm: parseFloat(distKm),
      fare,
      date: date.toISOString(),
      status,
    });
  }

  return rides;
}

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
    'in-progress': 'In Progress',
  };
  return (
    <span className={`dra__status dra__status--${status}`}>
      <span className="dra__status-dot" />
      {labels[status] ?? status}
    </span>
  );
}

// ─── Format date to YYYY-MM-DD ───────────────────────────────────────────
function fmtDate(iso) {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function fmtTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

// ─── Main component ──────────────────────────────────────────────────────
export default function DriverRideArchive({
  driverId = 'DRV-0042',
  driverName = 'Rajesh Kumar',
}) {
  const rides = useMemo(() => generateRideHistory(driverId), [driverId]);

  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // ── Filtered data ──────────────────────────────────────────────────────
  const filteredRides = useMemo(() => {
    let data = rides;

    // Date range filter
    if (dateFrom) {
      const from = new Date(dateFrom);
      from.setHours(0, 0, 0, 0);
      data = data.filter((r) => new Date(r.date) >= from);
    }
    if (dateTo) {
      const to = new Date(dateTo);
      to.setHours(23, 59, 59, 999);
      data = data.filter((r) => new Date(r.date) <= to);
    }

    // Search filter (ride ID or passenger name)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      data = data.filter(
        (r) =>
          r.id.toLowerCase().includes(q) ||
          r.passenger.toLowerCase().includes(q),
      );
    }

    return data;
  }, [rides, dateFrom, dateTo, searchQuery]);

  // ── Summary calculations ───────────────────────────────────────────────
  const summary = useMemo(() => {
    const completed = filteredRides.filter((r) => r.status === 'completed');
    const totalFare = completed.reduce((s, r) => s + r.fare, 0);
    const totalDist = completed.reduce((s, r) => s + r.distanceKm, 0);
    return { totalFare, totalDist: totalDist.toFixed(1), completedCount: completed.length };
  }, [filteredRides]);

  const handleSearch = useCallback((e) => setSearchQuery(e.target.value), []);
  const handleDateFrom = useCallback((e) => setDateFrom(e.target.value), []);
  const handleDateTo = useCallback((e) => setDateTo(e.target.value), []);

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
        <span className="dra__count">{rides.length} trips</span>
      </div>

      {/* ── Driver identity band ────────────────────────────────────────── */}
      <div className="dra__driver-band">
        <span className="dra__driver-avatar" aria-hidden="true">{initials}</span>
        <div className="dra__driver-info">
          <span className="dra__driver-name">{driverName}</span>
          <span className="dra__driver-id">{driverId}</span>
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

      {/* ── Data Table ──────────────────────────────────────────────────── */}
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

            {filteredRides.map((ride) => (
              <motion.tr
                key={ride.id}
                className="dra__row"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.15 }}
              >
                {/* Ride ID (#TRP-8912) — JetBrains Mono */}
                <td className="dra__td">
                  <span className="dra__ride-id">
                    <span className="dra__ride-id-hash">#</span>{ride.id}
                  </span>
                </td>

                {/* Passenger Name — Cormorant Garamond italic */}
                <td className="dra__td">
                  <span className="dra__passenger">{ride.passenger}</span>
                </td>

                {/* Distance (14.2 km) — JetBrains Mono */}
                <td className="dra__td">
                  <span className="dra__distance">
                    {ride.distanceKm.toFixed(1)}
                    <span className="dra__distance-unit"> km</span>
                  </span>
                </td>

                {/* Fare (₹4,500) — JetBrains Mono */}
                <td className="dra__td">
                  <span className="dra__fare">
                    <span className="dra__fare-symbol">₹</span>
                    {ride.fare.toLocaleString('en-IN')}
                  </span>
                </td>

                {/* Date (2026-03-10) — JetBrains Mono */}
                <td className="dra__td">
                  <span className="dra__date">{fmtDate(ride.date)}</span>
                  <span className="dra__time">{fmtTime(ride.date)}</span>
                </td>

                {/* Status badge */}
                <td className="dra__td" style={{ textAlign: 'center' }}>
                  <StatusBadge status={ride.status} />
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Footer Summary ──────────────────────────────────────────────── */}
      <div className="dra__footer">
        <span className="dra__footer-stat">
          Showing <strong>{filteredRides.length}</strong> of {rides.length} trips
          &nbsp;·&nbsp; <strong>{summary.completedCount}</strong> completed
        </span>
        <span className="dra__footer-earnings">
          Total Distance: <span className="dra__footer-earnings-value">{summary.totalDist} km</span>
          &nbsp;&nbsp;·&nbsp;&nbsp;
          Total Earned: <span className="dra__footer-earnings-value">₹{summary.totalFare.toLocaleString('en-IN')}</span>
        </span>
      </div>
    </section>
  );
}
