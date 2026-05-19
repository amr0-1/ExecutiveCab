import { useState, useEffect, useCallback } from 'react';
import { Loader, AlertCircle, CheckCircle, ChevronRight } from 'lucide-react';
import { getComplaints } from '../../api/adminApi';
import './QA_IncidentBoard.css';

const SEVERITY_ORDER = { urgent: 0, high: 1, medium: 2, low: 3 };
const FILTERS = ['all', 'urgent', 'high', 'medium', 'low'];
const STATUS_LABELS = {
  open: 'Open',
  in_review: 'In Review',
  resolved: 'Resolved',
  closed: 'Closed',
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
  const statusClass = status === 'resolved' || status === 'closed' ? 'qib__status--resolved' : 
                      status === 'in_review' ? 'qib__status--investigating' : 'qib__status--open';
  return (
    <span className={`qib__status ${statusClass}`}>
      {STATUS_LABELS[status] || 'Open'}
    </span>
  );
}

function RoleBadge({ role }) {
  const isDriver = role === 'driver';
  return (
    <span
      className="qib__role-badge"
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: '6px',
        fontSize: '0.65rem',
        fontFamily: "'JetBrains Mono', monospace",
        fontWeight: 600,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        background: isDriver ? 'rgba(100, 180, 255, 0.10)' : 'rgba(200, 191, 176, 0.08)',
        border: `1px solid ${isDriver ? 'rgba(100, 180, 255, 0.20)' : 'rgba(200, 191, 176, 0.15)'}`,
        color: isDriver ? 'rgba(130, 200, 255, 0.90)' : 'rgba(200, 191, 176, 0.65)',
      }}
    >
      {role || 'passenger'}
    </span>
  );
}

function ComplaintCard({ complaint, onInvestigate }) {
  const ticketId = complaint._id ? `CMP-${complaint._id.toString().slice(-8).toUpperCase()}` : 'N/A';
  const isHighSeverity = complaint.priority === 'high' || complaint.priority === 'urgent';
  const userName = complaint.user?.name || 'Unknown User';
  const userRole = complaint.user?.role || 'passenger';

  return (
    <article className={`qib__card${isHighSeverity ? ' qib__card--high' : ''}`}>
      <div className="qib__card-header">
        <span className="qib__trip-id">{ticketId}</span>
        <SeverityBadge level={complaint.priority} />
        <StatusBadge status={complaint.status} />
      </div>

      <h3 className="qib__subject">{complaint.subject || 'No subject'}</h3>
      <p className="qib__complaint">
        {complaint.description?.length > 150 
          ? `${complaint.description.substring(0, 150)}...`
          : complaint.description || 'No description provided'}
      </p>

      <div className="qib__meta">
        <span className="qib__user">
          User: {userName} <RoleBadge role={userRole} />
        </span>
        {complaint.category && (
          <span className="qib__ride-ref" style={{ textTransform: 'capitalize' }}>
            Category: {complaint.category.replace(/_/g, ' ')}
          </span>
        )}
        {complaint.rideId && (
          <span className="qib__ride-ref">
            Ride: {typeof complaint.rideId === 'object' 
              ? `→ ${complaint.rideId.dropoff_address || 'Trip'}` 
              : complaint.rideId.toString().slice(-6).toUpperCase()}
          </span>
        )}
      </div>

      <div className="qib__card-footer">
        <span className="qib__timestamp">
          {new Date(complaint.createdAt).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
        <button
          className="qib__investigate-btn"
          onClick={() => onInvestigate(complaint)}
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
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({ total: 0, open: 0, inReview: 0, resolved: 0 });

  const fetchComplaints = useCallback(async () => {
    try {
      setError(null);
      const data = await getComplaints();
      const fetched = data.complaints || [];
      setComplaints(fetched);

      const newStats = {
        total: fetched.length,
        open: fetched.filter(c => c.status === 'open').length,
        inReview: fetched.filter(c => c.status === 'in_review').length,
        resolved: fetched.filter(c => c.status === 'resolved' || c.status === 'closed').length,
      };
      setStats(newStats);
    } catch (err) {
      setError(err.message || 'Failed to load complaints');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const filtered = filter === 'all'
    ? [...complaints].sort((a, b) => 
        (SEVERITY_ORDER[a.priority] ?? 99) - (SEVERITY_ORDER[b.priority] ?? 99)
      )
    : complaints.filter(c => c.priority === filter);

  const highCount = complaints.filter(c => c.priority === 'high' || c.priority === 'urgent').length;

  const handleInvestigate = useCallback((complaint) => {
    console.log('[QA] Investigating complaint:', complaint);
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
            <span className="qib__stat-value">{stats.inReview}</span>
            <span className="qib__stat-label">In Review</span>
          </span>
          <span className="qib__stat">
            <span className="qib__stat-value">{stats.resolved}</span>
            <span className="qib__stat-label">Resolved</span>
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="qib__filters" role="tablist" aria-label="Priority filter">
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
                {complaints.filter(c => c.priority === f).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* High severity alert */}
      {highCount > 0 && (
        <div className="qib__alert">
          <AlertCircle size={16} />
          <span>{highCount} high/urgent priority complaint{highCount !== 1 ? 's' : ''} require{highCount === 1 ? 's' : ''} attention</span>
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
          <button onClick={fetchComplaints} className="qib__retry-btn">
            Retry
          </button>
        </div>
      ) : filtered.length > 0 ? (
        <div className="qib__grid">
          {filtered.map(complaint => (
            <ComplaintCard
              key={complaint._id}
              complaint={complaint}
              onInvestigate={handleInvestigate}
            />
          ))}
        </div>
      ) : (
        <div className="qib__empty">
          <CheckCircle size={48} className="qib__empty-icon" />
          <span className="qib__empty-text">NO COMPLAINTS</span>
          <span className="qib__empty-subtext">
            {filter !== 'all' ? `No ${filter} priority complaints found` : 'All complaints have been resolved'}
          </span>
        </div>
      )}
    </section>
  );
}
