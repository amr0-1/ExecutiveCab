import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogOut } from 'lucide-react';
import OnlineOfflineToggle from './OnlineOfflineToggle';
import { logout } from '../../../utils/logout';
import './DriverSidebar.css';

const HEAVY_SPRING = { damping: 24, stiffness: 130, mass: 1.2 };

const NAV_ITEMS = [
  { id: 'home',     icon: '◈', label: 'Home' },
  { id: 'request',  icon: '⟁', label: 'Ride Request' },
  { id: 'earnings', icon: '₹', label: 'Earnings' },
  { id: 'rides',    icon: '⟐', label: 'Ride History' },
  { id: 'support',  icon: '⚑', label: 'Support' },
];

function getTimeGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Morning';
  if (h < 17) return 'Afternoon';
  return 'Evening';
}

export default function DriverSidebar({ activeTab, onTabChange, isOnline, onToggle, driverName = 'Rajesh' }) {
  const navigate = useNavigate();
  return (
    <motion.aside
      className="ds"
      initial={{ x: -260, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ type: 'spring', ...HEAVY_SPRING }}
    >
      {/* Brand */}
      <div className="ds__brand">
        <h1 className="ds__brand-title">Executive</h1>
        <span className="ds__brand-sub">Driver Portal</span>
      </div>

      {/* Online/Offline toggle */}
      <div className="ds__toggle-section">
        <OnlineOfflineToggle isOnline={isOnline} onToggle={onToggle} />
      </div>

      {/* Navigation */}
      <nav className="ds__nav">
        {NAV_ITEMS.map((item) => (
          <motion.button
            key={item.id}
            className={`ds__nav-btn ${activeTab === item.id ? 'ds__nav-btn--active' : ''}`}
            onClick={() => onTabChange(item.id)}
            whileHover={{ x: 2 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', damping: 28, stiffness: 220 }}
          >
            {activeTab === item.id && (
              <motion.div
                className="ds__nav-active-bar"
                layoutId="ds-active-bar"
                transition={{ type: 'spring', damping: 28, stiffness: 220 }}
              />
            )}
            <span className="ds__nav-icon">{item.icon}</span>
            <span className="ds__nav-label">{item.label}</span>
          </motion.button>
        ))}
      </nav>

      {/* Bottom greeting */}
      <div className="ds__greeting">
        <p className="ds__greeting-text">
          Good {getTimeGreeting()}, <strong>{driverName}</strong>
        </p>
        <div className="ds__status-row">
          <motion.div
            className="ds__status-pip"
            animate={{
              background: isOnline ? '#c8bfb0' : 'rgba(255,255,255,0.2)',
              boxShadow: isOnline
                ? '0 0 8px rgba(200,191,176,0.5)'
                : '0 0 4px rgba(255,255,255,0.05)',
            }}
          />
          <span className="ds__status-label">
            {isOnline ? 'Online' : 'Offline'}
          </span>
        </div>
      </div>

      {/* Profile & Settings */}
      <motion.button
        className={`ds__nav-btn ${activeTab === 'profile' ? 'ds__nav-btn--active' : ''}`}
        style={{ opacity: activeTab === 'profile' ? 1 : 0.6 }}
        onClick={() => onTabChange('profile')}
        whileHover={{ x: 2, opacity: 1 }}
        whileTap={{ scale: 0.97 }}
        transition={{ type: 'spring', damping: 28, stiffness: 220 }}
      >
        <span className="ds__nav-icon">⚙</span>
        <span className="ds__nav-label">Profile &amp; Settings</span>
      </motion.button>

      {/* Logout */}
      <motion.button
        className="ds__nav-btn"
        style={{ marginTop: 4, opacity: 0.6 }}
        onClick={() => logout()}
        whileHover={{ x: 2, opacity: 1 }}
        whileTap={{ scale: 0.97 }}
        transition={{ type: 'spring', damping: 28, stiffness: 220 }}
      >
        <span className="ds__nav-icon"><LogOut size={14} /></span>
        <span className="ds__nav-label">Sign Out</span>
      </motion.button>
    </motion.aside>
  );
}
