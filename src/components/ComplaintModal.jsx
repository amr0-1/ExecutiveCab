import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertCircle, CheckCircle, Loader } from 'lucide-react';
import './ComplaintModal.css';

const COMPLAINT_CATEGORIES = [
  { value: 'driver_behavior', label: 'Driver Behavior' },
  { value: 'vehicle_condition', label: 'Vehicle Condition' },
  { value: 'route_issue', label: 'Route Issue' },
  { value: 'fare_dispute', label: 'Fare Dispute' },
  { value: 'safety_concern', label: 'Safety Concern' },
  { value: 'app_issue', label: 'App Issue' },
  { value: 'other', label: 'Other' },
];

const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

const TOKEN_KEY = 'executive_token';

function authHeaders() {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function ComplaintModal({ isOpen, onClose, rideId, rideInfo }) {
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

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
  }, []);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();

    if (!formData.subject.trim()) {
      setError('Please enter a subject for your complaint');
      return;
    }

    if (!formData.description.trim()) {
      setError('Please describe your complaint in detail');
      return;
    }

    if (formData.description.trim().length < 20) {
      setError('Description must be at least 20 characters');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          rideId: rideId || null,
          subject: formData.subject.trim(),
          description: formData.description.trim(),
          category: formData.category,
          priority: formData.priority,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to submit complaint');
      }

      setSuccess(true);
      setTicketId(data.complaint?.ticketId || 'CMP-UNKNOWN');
    } catch (err) {
      setError(err.message || 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [formData, rideId]);

  const handleClose = useCallback(() => {
    setFormData({ subject: '', description: '', category: 'other', priority: 'medium' });
    setError(null);
    setSuccess(false);
    setTicketId(null);
    onClose();
  }, [onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="complaint-modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={handleClose}
        >
          <motion.div
            className="complaint-modal"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="complaint-modal-title"
          >
            {/* Header */}
            <div className="complaint-modal__header">
              <div className="complaint-modal__header-left">
                <AlertCircle size={20} className="complaint-modal__icon" />
                <h2 id="complaint-modal-title" className="complaint-modal__title">
                  Report an Issue
                </h2>
              </div>
              <button
                type="button"
                className="complaint-modal__close"
                onClick={handleClose}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            {/* Ride info */}
            {rideInfo && (
              <div className="complaint-modal__ride-info">
                <span className="complaint-modal__ride-label">Regarding Ride</span>
                <span className="complaint-modal__ride-route">
                  {rideInfo.pickup_address || 'Pickup'} → {rideInfo.dropoff_address || 'Dropoff'}
                </span>
              </div>
            )}

            {/* Content */}
            <div className="complaint-modal__body">
              {success ? (
                <div className="complaint-modal__success">
                  <CheckCircle size={48} className="complaint-modal__success-icon" />
                  <h3 className="complaint-modal__success-title">Complaint Submitted</h3>
                  <p className="complaint-modal__success-text">
                    Your complaint has been received. Our team will review it and get back to you shortly.
                  </p>
                  <div className="complaint-modal__ticket">
                    <span className="complaint-modal__ticket-label">Ticket ID</span>
                    <span className="complaint-modal__ticket-id">{ticketId}</span>
                  </div>
                  <button
                    type="button"
                    className="complaint-modal__btn complaint-modal__btn--primary"
                    onClick={handleClose}
                  >
                    Close
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="complaint-modal__form">
                  {/* Subject */}
                  <div className="complaint-modal__field">
                    <label htmlFor="subject" className="complaint-modal__label">
                      Subject <span className="complaint-modal__required">*</span>
                    </label>
                    <input
                      type="text"
                      id="subject"
                      name="subject"
                      className="complaint-modal__input"
                      placeholder="Brief summary of the issue"
                      value={formData.subject}
                      onChange={handleChange}
                      maxLength={200}
                      required
                    />
                    <span className="complaint-modal__char-count">
                      {formData.subject.length}/200
                    </span>
                  </div>

                  {/* Category */}
                  <div className="complaint-modal__field">
                    <label htmlFor="category" className="complaint-modal__label">
                      Category
                    </label>
                    <select
                      id="category"
                      name="category"
                      className="complaint-modal__select"
                      value={formData.category}
                      onChange={handleChange}
                    >
                      {COMPLAINT_CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Priority */}
                  <div className="complaint-modal__field">
                    <label htmlFor="priority" className="complaint-modal__label">
                      Priority
                    </label>
                    <select
                      id="priority"
                      name="priority"
                      className="complaint-modal__select"
                      value={formData.priority}
                      onChange={handleChange}
                    >
                      {PRIORITIES.map((pri) => (
                        <option key={pri.value} value={pri.value}>
                          {pri.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Description */}
                  <div className="complaint-modal__field">
                    <label htmlFor="description" className="complaint-modal__label">
                      Description <span className="complaint-modal__required">*</span>
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      className="complaint-modal__textarea"
                      placeholder="Please describe the issue in detail. Include any relevant information such as time, location, driver's name, etc."
                      value={formData.description}
                      onChange={handleChange}
                      rows={5}
                      maxLength={2000}
                      required
                    />
                    <span className="complaint-modal__char-count">
                      {formData.description.length}/2000
                    </span>
                  </div>

                  {/* Error */}
                  {error && (
                    <div className="complaint-modal__error">
                      <AlertCircle size={16} />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="complaint-modal__actions">
                    <button
                      type="button"
                      className="complaint-modal__btn complaint-modal__btn--ghost"
                      onClick={handleClose}
                      disabled={loading}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="complaint-modal__btn complaint-modal__btn--primary"
                      disabled={loading}
                    >
                      {loading ? (
                        <span className="complaint-modal__loading">
                          <Loader size={16} className="complaint-modal__spinner" />
                          Submitting...
                        </span>
                      ) : (
                        'Submit Complaint'
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
