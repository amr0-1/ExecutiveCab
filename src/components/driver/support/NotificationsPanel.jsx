/* ─────────────────────────────────────────────────────
   NotificationsPanel
   Slide-down smoked glass alerts: rides · earnings · docs
   Premium Executive Ride-Booking · Vantablack / Metal
   ───────────────────────────────────────────────────── */
import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Bell, Car, DollarSign, FileWarning, Info, BellOff, Loader,
} from 'lucide-react';
import socketService from '../../../services/socketService';
import './NotificationsPanel.css';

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

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'ride', label: 'Rides' },
  { key: 'earn', label: 'Earnings' },
  { key: 'doc', label: 'Docs' },
];

const TYPE_MAP = {
  ride_request:     'ride',
  ride_accepted:    'ride',
  ride_completed:   'ride',
  ride_cancelled:   'ride',
  payment:          'earn',
  earning:          'earn',
  document:         'doc',
  emergency:        'system',
  system:           'system',
  broadcast:        'system',
};

const ICON_MAP = {
  ride: { Icon: Car, cls: 'np__icon-wrap--ride' },
  earn: { Icon: DollarSign, cls: 'np__icon-wrap--earn' },
  doc:  { Icon: FileWarning, cls: 'np__icon-wrap--doc' },
  system: { Icon: Info, cls: 'np__icon-wrap--system' },
};

function formatRelativeTime(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(diff / 3600000);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(diff / 86400000);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function NotificationsPanel({ open, onClose }) {
  const [activeTab, setActiveTab] = useState('all');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ── Fetch notifications from API ──────────────────────────────────────────
  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/notifications?limit=50`, {
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to fetch notifications');

      // Transform API shape → component shape
      const mapped = (json.notifications || []).map((n) => ({
        id: n._id,
        type: TYPE_MAP[n.type] || 'system',
        title: n.title || 'Notification',
        body: n.message || '',
        time: formatRelativeTime(n.createdAt),
        unread: !n.read,
      }));
      setItems(mapped);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) fetchNotifications();
  }, [open, fetchNotifications]);

  // ── Socket.io: listen for real-time broadcast notifications ────────────────
  useEffect(() => {
    if (!open) return;
    const unsubscribe = socketService.onNotificationBroadcast?.((data) => {
      setItems((prev) => [
        {
          id: data._id || `live-${Date.now()}`,
          type: TYPE_MAP[data.type] || 'system',
          title: data.title || 'New Notification',
          body: data.message || '',
          time: 'Just now',
          unread: true,
        },
        ...prev,
      ]);
    });
    return () => unsubscribe?.();
  }, [open]);

  const filtered = useMemo(
    () => (activeTab === 'all' ? items : items.filter((n) => n.type === activeTab)),
    [activeTab, items],
  );

  const unreadCount = items.filter((n) => n.unread).length;

  // ── Mark all as read ──────────────────────────────────────────────────────
  const handleClear = async () => {
    try {
      await fetch(`${API_BASE}/api/notifications/read-all`, {
        method: 'PATCH',
        headers: authHeaders(),
      });
      setItems((prev) => prev.map((n) => ({ ...n, unread: false })));
    } catch (err) {
      console.error('[NotificationsPanel] Mark all read failed:', err.message);
    }
  };

  const tabIndex = TABS.findIndex((t) => t.key === activeTab);

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* backdrop */}
          <motion.div
            className="np__overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />

          {/* panel */}
          <motion.div
            className="np__panel"
            initial={{ y: '-100%' }}
            animate={{ y: 0 }}
            exit={{ y: '-100%' }}
            transition={{ type: 'spring', ...HEAVY_SPRING }}
          >
            {/* header */}
            <div className="np__header">
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <Bell size={16} style={{ color: '#c8bfb0', marginRight: 8 }} />
                <span className="np__title">Notifications</span>
                {unreadCount > 0 && <span className="np__badge">{unreadCount}</span>}
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {items.length > 0 && (
                  <button className="np__clear-btn" onClick={handleClear}>
                    Clear all
                  </button>
                )}
                <button className="np__close-btn" onClick={onClose}>
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* tabs */}
            <div className="np__tabs">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  className={`np__tab ${activeTab === t.key ? 'np__tab--active' : ''}`}
                  onClick={() => setActiveTab(t.key)}
                >
                  {t.label}
                </button>
              ))}
              <motion.div
                className="np__tab-indicator"
                layoutId="np-tab-ind"
                style={{
                  left: `${tabIndex * 25}%`,
                  width: '25%',
                }}
                transition={{ type: 'spring', damping: 28, stiffness: 220 }}
              />
            </div>

            {/* Loading */}
            {loading && (
              <div className="np__empty">
                <Loader size={24} className="np__spinner" />
                <span className="np__empty-text">Loading…</span>
              </div>
            )}

            {/* Error */}
            {error && !loading && (
              <div className="np__empty">
                <span className="np__empty-text">{error}</span>
                <button className="np__clear-btn" onClick={fetchNotifications} style={{ marginTop: 8 }}>
                  Retry
                </button>
              </div>
            )}

            {/* list */}
            {!loading && !error && (
              <div className="np__list">
                <AnimatePresence mode="popLayout">
                  {filtered.length === 0 ? (
                    <motion.div
                      key="empty"
                      className="np__empty"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <BellOff size={32} />
                      <span className="np__empty-text">No notifications</span>
                    </motion.div>
                  ) : (
                    filtered.map((n) => {
                      const info = ICON_MAP[n.type] || ICON_MAP.system;
                      return (
                        <motion.div
                          key={n.id}
                          className={`np__card ${n.unread ? 'np__card--unread' : ''}`}
                          layout
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: 60, transition: { duration: 0.2 } }}
                          transition={{ type: 'spring', damping: 26, stiffness: 180 }}
                        >
                          <div className={`np__icon-wrap ${info.cls}`}>
                            <info.Icon size={18} />
                          </div>
                          <div className="np__content">
                            <div className="np__card-title">{n.title}</div>
                            <div className="np__card-body">{n.body}</div>
                            <div className="np__card-time" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                              {n.time}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </AnimatePresence>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
