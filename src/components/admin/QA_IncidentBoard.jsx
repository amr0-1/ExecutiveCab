import { useState, useCallback } from 'react';
import './QA_IncidentBoard.css';

/* ── Mock Incident Data ──────────────────────────── */
const INCIDENTS = [
  {
    id: 'INC-20260308-0041',
    tripRef: 'TRP-7A2F91',
    complaint: 'Driver took an unnecessarily long route through downtown, adding 18 minutes and ₹240 to the fare. GPS log confirms deviation from optimal path.',
    severity: 'high',
    category: 'Route Manipulation',
    reporter: 'Ananya Deshmukh',
    driverName: 'Rajesh Mehta',
    timestamp: '2026-03-08 21:34',
    rating: 1.5,
  },
  {
    id: 'INC-20260307-0038',
    tripRef: 'TRP-5C8E12',
    complaint: 'Vehicle interior was unclean with stains on the rear seat. Air conditioning was not functioning despite premium fare charged.',
    severity: 'medium',
    category: 'Vehicle Condition',
    reporter: 'Vikram Patel',
    driverName: 'Suresh Yadav',
    timestamp: '2026-03-07 14:12',
    rating: 2.0,
  },
  {
    id: 'INC-20260307-0036',
    tripRef: 'TRP-9D4B67',
    complaint: 'Driver was on a phone call for the entire duration of the ride, driving erratically. Passenger felt unsafe.',
    severity: 'high',
    category: 'Safety Concern',
    reporter: 'Priya Nair',
    driverName: 'Anil Kumar',
    timestamp: '2026-03-07 09:48',
    rating: 1.0,
  },
  {
    id: 'INC-20260306-0033',
    tripRef: 'TRP-3F1A84',
    complaint: 'Fare was ₹80 higher than the estimated amount. No surge pricing was active at the time of booking.',
    severity: 'medium',
    category: 'Fare Dispute',
    reporter: 'Deepak Sharma',
    driverName: 'Mohammed Irfan',
    timestamp: '2026-03-06 18:55',
    rating: 2.5,
  },
  {
    id: 'INC-20260305-0029',
    tripRef: 'TRP-8E7C35',
    complaint: 'Driver cancelled after accepting ride and making passenger wait 12 minutes. Rebooked at surge pricing.',
    severity: 'high',
    category: 'Cancellation Abuse',
    reporter: 'Kavita Reddy',
    driverName: 'Prakash Joshi',
    timestamp: '2026-03-05 08:22',
    rating: 1.0,
  },
  {
    id: 'INC-20260304-0025',
    tripRef: 'TRP-2B9D46',
    complaint: 'Minor delay in pickup — arrived 5 minutes after estimated time. Passenger had alternate transport options.',
    severity: 'low',
    category: 'Late Pickup',
    reporter: 'Arjun Menon',
    driverName: 'Ganesh Pillai',
    timestamp: '2026-03-04 16:30',
    rating: 3.5,
  },
];

const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 };
const FILTERS = ['all', 'high', 'medium', 'low'];

/* ── Icon: Star ── */
function StarIcon() {
  return (
    <svg className="qib__meta-icon" viewBox="0 0 16 16" fill="currentColor">
      <path d="M8 1l2.1 4.3 4.7.7-3.4 3.3.8 4.7L8 11.8 3.8 14l.8-4.7L1.2 6l4.7-.7z" />
    </svg>
  );
}

/* ── Icon: User ── */
function UserIcon() {
  return (
    <svg className="qib__meta-icon" viewBox="0 0 16 16" fill="currentColor">
      <path d="M8 8a3 3 0 100-6 3 3 0 000 6zm0 1c-3.3 0-6 1.8-6 4v1h12v-1c0-2.2-2.7-4-6-4z" />
    </svg>
  );
}

/* ── Severity Badge ── */
function SeverityBadge({ level }) {
  return (
    <span className={`qib__badge qib__badge--${level}`}>
      <span className="qib__badge-dot" />
      {level}
    </span>
  );
}

/* ── Complaint Card ── */
function ComplaintCard({ incident, onInvestigate }) {
  const isHigh = incident.severity === 'high';

  return (
    <article className={`qib__card${isHigh ? ' qib__card--high' : ''}`}>
      <div className="qib__card-top">
        <span className="qib__trip-id">{incident.tripRef}</span>
        <SeverityBadge level={incident.severity} />
      </div>

      <p className="qib__complaint">{incident.complaint}</p>

      <div className="qib__meta">
        <span className="qib__meta-item">
          <UserIcon />
          {incident.driverName}
        </span>
        <span className="qib__meta-item">
          <StarIcon />
          {incident.rating.toFixed(1)}
        </span>
        <span className="qib__category-tag">{incident.category}</span>
      </div>

      <div className="qib__card-top">
        <span className="qib__timestamp">{incident.id} &middot; {incident.timestamp}</span>
        <button
          className="qib__investigate-btn"
          onClick={() => onInvestigate(incident.id)}
        >
          Investigate
        </button>
      </div>
    </article>
  );
}

/* ════════════════════════════════════════════════════
   Main: QA Incident Board
   ════════════════════════════════════════════════════ */
export default function QA_IncidentBoard() {
  const [filter, setFilter] = useState('all');

  const filtered = filter === 'all'
    ? [...INCIDENTS].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
    : INCIDENTS.filter(i => i.severity === filter);

  const highCount = INCIDENTS.filter(i => i.severity === 'high').length;

  const handleInvestigate = useCallback((incidentId) => {
    // Placeholder — would open a detail modal / drawer
    console.log('[QA] Investigating incident:', incidentId);
  }, []);

  return (
    <section className="qib" role="region" aria-label="QA Incident Board">
      {/* Header */}
      <div className="qib__header">
        <h2 className="qib__title">Incident Board</h2>
        <span className="qib__count">
          <strong>{highCount}</strong> high severity &middot; {INCIDENTS.length} total
        </span>
      </div>

      {/* Filters */}
      <div className="qib__filters" role="tablist" aria-label="Severity filter">
        {FILTERS.map(f => (
          <button
            key={f}
            className={`qib__filter-btn${filter === f ? ' qib__filter-btn--active' : ''}`}
            onClick={() => setFilter(f)}
            role="tab"
            aria-selected={filter === f}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Card Grid */}
      {filtered.length > 0 ? (
        <div className="qib__grid">
          {filtered.map(incident => (
            <ComplaintCard
              key={incident.id}
              incident={incident}
              onInvestigate={handleInvestigate}
            />
          ))}
        </div>
      ) : (
        <div className="qib__empty">
          <div className="qib__empty-icon">✓</div>
          NO INCIDENTS MATCHING FILTER
        </div>
      )}
    </section>
  );
}
