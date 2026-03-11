/* ─────────────────────────────────────────────────────
   NotificationsPanel
   Slide-down smoked glass alerts: rides · earnings · docs
   Premium Executive Ride-Booking · Vantablack / Metal
   ───────────────────────────────────────────────────── */
import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Bell, Car, DollarSign, FileWarning, Info, BellOff,
} from 'lucide-react';
import './NotificationsPanel.css';

const HEAVY_SPRING = { damping: 24, stiffness: 130, mass: 1.2 };

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'ride', label: 'Rides' },
  { key: 'earn', label: 'Earnings' },
  { key: 'doc', label: 'Docs' },
];

const ICON_MAP = {
  ride: { Icon: Car, cls: 'np__icon-wrap--ride' },
  earn: { Icon: DollarSign, cls: 'np__icon-wrap--earn' },
  doc:  { Icon: FileWarning, cls: 'np__icon-wrap--doc' },
  system: { Icon: Info, cls: 'np__icon-wrap--system' },
};

/* ── sample data (replace with real feed) ── */
const SEED = [
  { id: 1, type: 'ride', title: 'New Ride Request', body: 'Executive sedan pickup at Terminal 3, Gate B — 2.4 km away.', time: '2 min ago', unread: true },
  { id: 2, type: 'earn', title: 'Earnings Credited', body: '₹1,840 deposited for 6 completed trips today.', time: '18 min ago', unread: true },
  { id: 3, type: 'doc', title: 'Insurance Expiring', body: 'Your vehicle insurance expires in 5 days. Upload renewal.', time: '1 hr ago', unread: false },
  { id: 4, type: 'ride', title: 'Ride Cancelled', body: 'Passenger cancelled the Connaught Place trip.', time: '2 hr ago', unread: false },
  { id: 5, type: 'system', title: 'App Update Available', body: 'Version 3.2.0 includes improved navigation and performance.', time: '5 hr ago', unread: false },
  { id: 6, type: 'earn', title: 'Weekly Bonus Unlocked', body: 'Complete 3 more trips to claim your ₹500 weekly bonus.', time: '8 hr ago', unread: false },
];

function timeLabel(t) { return t; }

export default function NotificationsPanel({ open, onClose }) {
  const [activeTab, setActiveTab] = useState('all');
  const [items, setItems] = useState(SEED);

  const filtered = useMemo(
    () => (activeTab === 'all' ? items : items.filter((n) => n.type === activeTab)),
    [activeTab, items],
  );

  const unreadCount = items.filter((n) => n.unread).length;

  const handleClear = () => setItems([]);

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

            {/* list */}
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
                          <div className="np__card-time">{timeLabel(n.time)}</div>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
