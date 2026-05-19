/* ─────────────────────────────────────────────────────
   DriverComplaintPanel
   Submit & track complaints from the driver side.
   Backend already supports drivers (Complaint.user is generic ObjectId).
   Premium Executive Ride-Booking · Vantablack / Metal
   ───────────────────────────────────────────────────── */
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertCircle, CheckCircle, Loader, Send, Clock, FileText } from 'lucide-react';
import './DriverComplaintPanel.css';

const HEAVY_SPRING = { damping: 24, stiffness: 130, mass: 1.2 };
const TOKEN_KEY = 'executive_token';
const API_BASE = import.meta.env.VITE_API_URL || '';

function authHeaders() {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

const DRIVER_CATEGORIES = [
  { value: 'passenger_behavior', label: 'Passenger Behavior' },
  { value: 'route_issue', label: 'Route / Navigation' },
  { value: 'fare_dispute', label: 'Fare Dispute' },
  { value: 'safety_concern', label: 'Safety Concern' },
  { value: 'app_issue', label: 'App / Technical Issue' },
  { value: 'payment_issue', label: 'Payment Issue' },
  { value: 'other', label: 'Other' },
];

const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

const STATUS_BADGE = {
  open:      { label: 'Open',      className: 'dcp__status--open' },
  in_review: { label: 'In Review', className: 'dcp__status--review' },
  resolved:  { label: 'Resolved',  className: 'dcp__status--resolved' },
  closed:    { label: 'Closed',    className: 'dcp__status--closed' },
};

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function DriverComplaintPanel({ open, onClose }) {
  const [tab, setTab] = useState('new');      // 'new' | 'history'
  const [formData, setFormData] = useState({
    subject: '',
    description: '',
    category: 'other',
    priority: 'medium',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [ticketId, setTicketId] = useState(null);

  // History state
  const [complaints, setComplaints] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState(null);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
  }, []);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (!formData.subject.trim()) {
      setError('Please enter a subject');
      return;
    }
    if (formData.description.trim().length < 20) {
      setError('Description must be at least 20 characters');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/complaints`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          subject: formData.subject.trim(),
          description: formData.description.trim(),
          category: formData.category,
          priority: formData.priority,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Submission failed');

      setSuccess(true);
      setTicketId(data.complaint?.ticketId || 'CMP-UNKNOWN');
    } catch (err) {
      setError(err.message || 'Network error');
    } finally {
      setLoading(false);
    }
  }, [formData]);

  const fetchHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const res = await fetch(`${API_BASE}/api/complaints`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to fetch');
      setComplaints(data.complaints || []);
    } catch (err) {
      setHistoryError(err.message);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open && tab === 'history') fetchHistory();
  }, [open, tab, fetchHistory]);

  const resetForm = useCallback(() => {
    setFormData({ subject: '', description: '', category: 'other', priority: 'medium' });
    setError(null);
    setSuccess(false);
    setTicketId(null);
  }, []);

  const handleClose = useCallback(() => {
    resetForm();
    setTab('new');
    onClose();
  }, [onClose, resetForm]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="dcp__overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleClose}
            style={{ position: 'fixed', inset: 0, zIndex: 99999, backgroundColor: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(12px)' }}
          />

          <motion.div
            className="dcp__sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', ...HEAVY_SPRING }}
            style={{ position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 100000, backgroundColor: '#0a0a0a', borderTop: '1px solid #222' }}
          >
            <div className="dcp__handle" />

            {/* Header */}
            <div className="dcp__header">
              <div className="dcp__header-left">
                <AlertCircle size={18} className="dcp__header-icon" />
                <span className="dcp__title">Report an Issue</span>
              </div>
              <button className="dcp__close-btn" onClick={handleClose} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            {/* Tab bar */}
            <div className="dcp__tabs">
              <button
                className={`dcp__tab${tab === 'new' ? ' dcp__tab--active' : ''}`}
                onClick={() => { setTab('new'); resetForm(); }}
              >
                <Send size={13} />
                <span>New Complaint</span>
              </button>
              <button
                className={`dcp__tab${tab === 'history' ? ' dcp__tab--active' : ''}`}
                onClick={() => setTab('history')}
              >
                <Clock size={13} />
                <span>History</span>
              </button>
            </div>

            {/* ── NEW COMPLAINT TAB ───────────────────────────────── */}
            {tab === 'new' && (
              <div className="dcp__body">
                {success ? (
                  <motion.div
                    className="dcp__success"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={HEAVY_SPRING}
                  >
                    <CheckCircle size={44} className="dcp__success-icon" />
                    <h3 className="dcp__success-title">Complaint Submitted</h3>
                    <p className="dcp__success-text">
                      Our team will review your report and respond shortly.
                    </p>
                    <div className="dcp__ticket">
                      <span className="dcp__ticket-label">TICKET ID</span>
                      <span className="dcp__ticket-id">{ticketId}</span>
                    </div>
                    <button className="dcp__btn dcp__btn--primary" onClick={handleClose}>
                      Close
                    </button>
                  </motion.div>
                ) : (
                  <form onSubmit={handleSubmit} className="dcp__form">
                    {/* Subject */}
                    <div className="dcp__field">
                      <label htmlFor="dcp-subject" className="dcp__label">
                        Subject <span className="dcp__required">*</span>
                      </label>
                      <input
                        type="text"
                        id="dcp-subject"
                        name="subject"
                        className="dcp__input"
                        placeholder="Brief summary of the issue"
                        value={formData.subject}
                        onChange={handleChange}
                        maxLength={200}
                        required
                      />
                      <span className="dcp__char-count">{formData.subject.length}/200</span>
                    </div>

                    {/* Category */}
                    <div className="dcp__field">
                      <label htmlFor="dcp-category" className="dcp__label">Category</label>
                      <select
                        id="dcp-category"
                        name="category"
                        className="dcp__select"
                        value={formData.category}
                        onChange={handleChange}
                      >
                        {DRIVER_CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                      </select>
                    </div>

                    {/* Priority */}
                    <div className="dcp__field">
                      <label htmlFor="dcp-priority" className="dcp__label">Priority</label>
                      <select
                        id="dcp-priority"
                        name="priority"
                        className="dcp__select"
                        value={formData.priority}
                        onChange={handleChange}
                      >
                        {PRIORITIES.map((p) => (
                          <option key={p.value} value={p.value}>{p.label}</option>
                        ))}
                      </select>
                    </div>

                    {/* Description */}
                    <div className="dcp__field">
                      <label htmlFor="dcp-description" className="dcp__label">
                        Description <span className="dcp__required">*</span>
                      </label>
                      <textarea
                        id="dcp-description"
                        name="description"
                        className="dcp__textarea"
                        placeholder="Describe the issue in detail — include time, location, and passenger behavior if relevant."
                        value={formData.description}
                        onChange={handleChange}
                        rows={5}
                        maxLength={2000}
                        required
                      />
                      <span className="dcp__char-count">{formData.description.length}/2000</span>
                    </div>

                    {/* Error */}
                    {error && (
                      <div className="dcp__error">
                        <AlertCircle size={14} />
                        <span>{error}</span>
                      </div>
                    )}

                    {/* Submit */}
                    <div className="dcp__actions">
                      <button
                        type="button"
                        className="dcp__btn dcp__btn--ghost"
                        onClick={handleClose}
                        disabled={loading}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="dcp__btn dcp__btn--primary"
                        disabled={loading}
                      >
                        {loading ? (
                          <span className="dcp__loading">
                            <Loader size={14} className="dcp__spinner" />
                            Submitting…
                          </span>
                        ) : (
                          <>
                            <Send size={14} />
                            Submit
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* ── HISTORY TAB ────────────────────────────────────── */}
            {tab === 'history' && (
              <div className="dcp__body">
                {historyLoading && (
                  <div className="dcp__center">
                    <Loader size={22} className="dcp__spinner" />
                    <span>Loading complaints…</span>
                  </div>
                )}

                {historyError && !historyLoading && (
                  <div className="dcp__center">
                    <span style={{ color: 'rgba(255,100,100,0.7)' }}>{historyError}</span>
                    <button className="dcp__retry-btn" onClick={fetchHistory}>Retry</button>
                  </div>
                )}

                {!historyLoading && !historyError && complaints.length === 0 && (
                  <div className="dcp__center dcp__empty">
                    <FileText size={28} style={{ color: 'rgba(200,191,176,0.25)' }} />
                    <span>No complaints filed yet</span>
                  </div>
                )}

                {!historyLoading && !historyError && complaints.length > 0 && (
                  <div className="dcp__list">
                    <AnimatePresence>
                      {complaints.map((c, idx) => {
                        const badge = STATUS_BADGE[c.status] || STATUS_BADGE.open;
                        return (
                          <motion.div
                            key={c._id || idx}
                            className="dcp__card"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ type: 'spring', damping: 26, stiffness: 180, delay: idx * 0.04 }}
                          >
                            <div className="dcp__card-top">
                              <span className="dcp__card-ticket">{c.ticketId}</span>
                              <span className={`dcp__status ${badge.className}`}>{badge.label}</span>
                            </div>
                            <span className="dcp__card-subject">{c.subject}</span>
                            <div className="dcp__card-meta">
                              <span>{formatDate(c.createdAt)}</span>
                              <span className="dcp__card-cat">{(c.category || '—').replace(/_/g, ' ')}</span>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
