import { useState, useCallback } from 'react';
import './QA_IncidentBoard.css';

/* ── Removed Mock Incident Data ──────────────────────────── */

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
        <span className="qib__category-tag">{incident.title || 'Unknown Issue'}</span>
      </div>

      <div className="qib__card-top">
        <span className="qib__timestamp">{incident._id?.slice(-6).toUpperCase()} &middot; {new Date(incident.createdAt).toLocaleString()}</span>
        <button
          className="qib__investigate-btn"
          onClick={() => onInvestigate(incident._id)}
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
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  import('react').then(({ useEffect }) => {
     useEffect(() => {
       const fetchIncidents = async () => {
         try {
           const token = localStorage.getItem('executive_token');
           const res = await fetch('/api/admin/incidents', {
             headers: token ? { Authorization: `Bearer ${token}` } : {}
           });
           const data = await res.json();
           if (data.success) {
             setIncidents(data.incidents || []);
           }
         } catch(err) {
            console.error('Failed to fetch incidents', err);
         } finally {
            setLoading(false);
         }
       };
       fetchIncidents();
     }, []);
  });

  const filtered = filter === 'all'
    ? [...incidents].sort((a, b) => (SEVERITY_ORDER[a.severity] ?? 99) - (SEVERITY_ORDER[b.severity] ?? 99))
    : incidents.filter(i => i.severity === filter);

  const highCount = incidents.filter(i => i.severity === 'high').length;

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
      {loading ? (
         <div className="qib__empty">LOADING INCIDENTS...</div>
      ) : filtered.length > 0 ? (
        <div className="qib__grid">
          {filtered.map(incident => (
            <ComplaintCard
              key={incident._id}
              incident={{
                 ...incident,
                 tripRef: incident.rideId?.slice(-6).toUpperCase() || 'N/A',
                 complaint: incident.description,
              }}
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
