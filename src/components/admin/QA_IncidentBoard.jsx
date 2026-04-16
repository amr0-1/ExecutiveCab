import { useState, useEffect, useCallback } from 'react';
import { Loader, AlertCircle, CheckCircle, ChevronRight } from 'lucide-react';
import { getIncidents } from '../../api/adminApi';
import './QA_IncidentBoard.css';

const SEVERITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };
const FILTERS = ['all', 'critical', 'high', 'medium', 'low'];
const STATUS_LABELS = {
  open: 'Open',
  investigating: 'Investigating',
  resolved: 'Resolved',
};

function SeverityBadge({ level }) {
  return (
    <span className={`qib__badge qib__badge--${level || 'medium'}`}>
      <span className="qib__badge-dot" />
      {level || 'medium'}
    </span>
  );
}

function StatusBadge({ status }) {
  const statusClass = status === 'resolved' ? 'qib__status--resolved' : 
                      status === 'investigating' ? 'qib__status--investigating' : 'qib__status--open';
  return (
    <span className={`qib__status ${statusClass}`}>
      {STATUS_LABELS[status] || 'Open'}
    </span>
  );
}

function ComplaintCard({ incident, onInvestigate }) {
  const ticketId = incident._id ? `CMP-${incident._id.toString().slice(-8).toUpperCase()}` : 'N/A';
  const isHighSeverity = incident.severity === 'high' || incident.severity === 'critical';

  return (
    <article className={`qib__card${isHighSeverity ? ' qib__card--high' : ''}`}>
      <div className="qib__card-header">
        <span className="qib__trip-id">{ticketId}</span>
        <SeverityBadge level={incident.severity} />
        <StatusBadge status={incident.status} />
      </div>

      <h3 className="qib__subject">{incident.subject || 'No subject'}</h3>
      <p className="qib__complaint">
        {incident.description?.length > 150 
          ? `${incident.description.substring(0, 150)}...`
          : incident.description || 'No description provided'}
      </p>

      {incident.user && (
        <div className="qib__meta">
          <span className="qib__user">
            User: {typeof incident.user === 'object' ? incident.user.name : 'N/A'}
          </span>
          {incident.rideId && (
            <span className="qib__ride-ref">
              Ride: {typeof incident.rideId === 'object' 
                ? `→ ${incident.rideId.dropoff_address || 'Trip'}` 
                : incident.rideId.toString().slice(-6).toUpperCase()}
            </span>
          )}
        </div>
      )}

      <div className="qib__card-footer">
        <span className="qib__timestamp">
          {new Date(incident.createdAt).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
        <button
          className="qib__investigate-btn"
          onClick={() => onInvestigate(incident)}
        >
          <span>Review</span>
          <ChevronRight size={14} />
        </button>
      </div>
    </article>
  );
}

export default function QA_IncidentBoard() {
  const [filter, setFilter] = useState('all');
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({ total: 0, open: 0, investigating: 0, resolved: 0 });

  const fetchIncidents = useCallback(async () => {
    try {
      setError(null);
      const data = await getIncidents();
      const fetchedIncidents = data.incidents || [];
      setIncidents(fetchedIncidents);

      const newStats = {
        total: fetchedIncidents.length,
        open: fetchedIncidents.filter(i => i.status === 'open').length,
        investigating: fetchedIncidents.filter(i => i.status === 'investigating').length,
        resolved: fetchedIncidents.filter(i => i.status === 'resolved' || i.status === 'closed').length,
      };
      setStats(newStats);
    } catch (err) {
      setError(err.message || 'Failed to load incidents');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  const filtered = filter === 'all'
    ? [...incidents].sort((a, b) => 
        (SEVERITY_ORDER[a.severity] ?? 99) - (SEVERITY_ORDER[b.severity] ?? 99)
      )
    : incidents.filter(i => i.severity === filter);

  const highCount = incidents.filter(i => i.severity === 'high' || i.severity === 'critical').length;

  const handleInvestigate = useCallback((incident) => {
    console.log('[QA] Investigating incident:', incident);
  }, []);

  return (
    <section className="qib" role="region" aria-label="QA Incident Board">
      {/* Header */}
      <div className="qib__header">
        <div className="qib__header-left">
          <AlertCircle size={20} className="qib__header-icon" />
          <h2 className="qib__title">Complaints Board</h2>
        </div>
        <div className="qib__stats">
          <span className="qib__stat">
            <span className="qib__stat-value">{stats.open}</span>
            <span className="qib__stat-label">Open</span>
          </span>
          <span className="qib__stat">
            <span className="qib__stat-value">{stats.investigating}</span>
            <span className="qib__stat-label">Active</span>
          </span>
          <span className="qib__stat">
            <span className="qib__stat-value">{stats.resolved}</span>
            <span className="qib__stat-label">Resolved</span>
          </span>
        </div>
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
            {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
            {f !== 'all' && (
              <span className="qib__filter-count">
                {incidents.filter(i => i.severity === f).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* High severity alert */}
      {highCount > 0 && (
        <div className="qib__alert">
          <AlertCircle size={16} />
          <span>{highCount} high/critical severity complaint{highCount !== 1 ? 's' : ''} require{highCount === 1 ? 's' : ''} attention</span>
        </div>
      )}

      {/* Card Grid */}
      {loading ? (
        <div className="qib__loading">
          <Loader size={24} className="qib__loading-spinner" />
          <span>LOADING COMPLAINTS...</span>
        </div>
      ) : error ? (
        <div className="qib__error">
          <AlertCircle size={24} />
          <span>{error}</span>
          <button onClick={fetchIncidents} className="qib__retry-btn">
            Retry
          </button>
        </div>
      ) : filtered.length > 0 ? (
        <div className="qib__grid">
          {filtered.map(incident => (
            <ComplaintCard
              key={incident._id}
              incident={incident}
              onInvestigate={handleInvestigate}
            />
          ))}
        </div>
      ) : (
        <div className="qib__empty">
          <CheckCircle size={48} className="qib__empty-icon" />
          <span className="qib__empty-text">NO COMPLAINTS</span>
          <span className="qib__empty-subtext">
            {filter !== 'all' ? `No ${filter} severity complaints found` : 'All complaints have been resolved'}
          </span>
        </div>
      )}
    </section>
  );
}
