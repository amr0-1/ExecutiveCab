import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './DriverProfile.css';

const HEAVY_SPRING = { damping: 24, stiffness: 130, mass: 1.2 };
const TOKEN_KEY = 'executive_token';

function authHeaders() {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

const DOC_STATUS = {
  verified: { label: 'Verified', cls: 'dp-doc--verified' },
  expiring: { label: 'Expiring Soon', cls: 'dp-doc--expiring' },
  pending: { label: 'Pending', cls: 'dp-doc--pending' },
  rejected: { label: 'Rejected', cls: 'dp-doc--rejected' },
};

export default function DriverProfile() {
  const [tab, setTab] = useState('vehicle');
  const [driver, setDriver] = useState(null);
  const [documents, setDocuments] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const tabs = ['vehicle', 'documents', 'account'];

  // ── Fetch profile + documents + stats on mount ─────────────────────────
  useEffect(() => {
    async function loadProfile() {
      setLoading(true);
      setError(null);
      try {
        const [profileRes, docsRes, statsRes] = await Promise.all([
          fetch('/api/profile', { headers: authHeaders() }),
          fetch('/api/driver/documents', { headers: authHeaders() }),
          fetch('/api/driver/stats', { headers: authHeaders() }),
        ]);

        const profileJson = await profileRes.json();
        const docsJson = await docsRes.json();
        const statsJson = await statsRes.json();

        if (profileRes.ok && profileJson.success) {
          setDriver(profileJson.user);
        }
        if (docsRes.ok && docsJson.success) {
          setDocuments(docsJson.documents);
        }
        if (statsRes.ok && statsJson.success) {
          setStats(statsJson.stats);
        }
      } catch (err) {
        console.error('Profile load failed:', err.message);
        setError('Unable to load profile data');
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  if (loading) {
    return (
      <motion.section
        className="dp"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'rgba(200,191,176,0.5)' }}>
          Loading profile…
        </div>
      </motion.section>
    );
  }

  if (error || !driver) {
    return (
      <motion.section
        className="dp"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'rgba(200,120,120,0.7)' }}>
          {error || 'Profile unavailable'}
        </div>
      </motion.section>
    );
  }

  return (
    <motion.section
      className="dp"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', ...HEAVY_SPRING }}
    >
      {/* ── Metallic ID Card ── */}
      <motion.div
        className="dp-card"
        whileHover={{ scale: 1.015, rotateY: 1 }}
        transition={{ type: 'spring', damping: 30, stiffness: 200 }}
      >
        <div className="dp-card__sheen" />

        {/* Chip */}
        <div className="dp-card__chip">
          <div className="dp-card__chip-lines">
            <span /><span /><span /><span />
          </div>
        </div>

        {/* Badge */}
        <div className="dp-card__badge">{driver._id?.slice(-4).toUpperCase() || '----'}</div>

        {/* Name */}
        <h2 className="dp-card__name">{driver.name}</h2>

        {/* Stats row */}
        <div className="dp-card__stats">
          <div className="dp-card__stat">
            <span className="dp-card__stat-val">{stats?.averageRating?.toFixed(1) ?? '—'}</span>
            <span className="dp-card__stat-lbl">Rating</span>
          </div>
          <div className="dp-card__stat-divider" />
          <div className="dp-card__stat">
            <span className="dp-card__stat-val">
              {(stats?.totalRides ?? 0).toLocaleString('en-IN')}
            </span>
            <span className="dp-card__stat-lbl">Trips</span>
          </div>
          <div className="dp-card__stat-divider" />
          <div className="dp-card__stat">
            <span className="dp-card__stat-val">
              {driver.createdAt ? new Date(driver.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short' }) : '—'}
            </span>
            <span className="dp-card__stat-lbl">Since</span>
          </div>
        </div>

        {/* Brand watermark */}
        <span className="dp-card__brand">EXECUTIVE RIDE</span>
      </motion.div>

      {/* ── Tab bar ── */}
      <div className="dp-tabs">
        {tabs.map((t) => (
          <button
            key={t}
            className={`dp-tabs__btn ${tab === t ? 'dp-tabs__btn--active' : ''}`}
            onClick={() => setTab(t)}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
            {tab === t && (
              <motion.div
                className="dp-tabs__indicator"
                layoutId="dp-tab-indicator"
                transition={{ type: 'spring', damping: 28, stiffness: 220 }}
              />
            )}
          </button>
        ))}
      </div>

      {/* ── Tab content ── */}
      <AnimatePresence mode="wait">
        {tab === 'vehicle' && (
          <motion.div
            key="vehicle"
            className="dp-panel"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={{ type: 'spring', damping: 26, stiffness: 180 }}
          >
            <VehiclePanel driver={driver} />
          </motion.div>
        )}
        {tab === 'documents' && (
          <motion.div
            key="documents"
            className="dp-panel"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={{ type: 'spring', damping: 26, stiffness: 180 }}
          >
            <DocumentsPanel documents={documents} />
          </motion.div>
        )}
        {tab === 'account' && (
          <motion.div
            key="account"
            className="dp-panel"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={{ type: 'spring', damping: 26, stiffness: 180 }}
          >
            <AccountPanel driver={driver} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

/* ── Sub-panels ── */

function VehiclePanel({ driver }) {
  // Vehicle info comes from the driver_profile embedded in User
  const v = driver.driver_profile?.vehicle || {};
  const rows = [
    ['Model', v.model || '—'],
    ['Tier', v.tier || '—'],
    ['Plate', v.license_plate || '—'],
  ];
  return (
    <div className="dp-detail-list">
      {rows.map(([label, value]) => (
        <div key={label} className="dp-detail-row">
          <span className="dp-detail-row__label">{label}</span>
          <span className="dp-detail-row__value">{value}</span>
        </div>
      ))}
    </div>
  );
}

function DocumentsPanel({ documents }) {
  if (!documents) {
    return (
      <div style={{ color: 'rgba(200,191,176,0.4)', fontSize: 13, padding: '16px 0' }}>
        No documents available
      </div>
    );
  }

  const docEntries = [
    { name: 'Driving License', key: 'license', path: documents.license },
    { name: 'Vehicle Registration', key: 'registration', path: documents.registration },
    { name: 'Insurance Policy', key: 'insurance', path: documents.insurance },
  ];

  return (
    <div className="dp-doc-list">
      {docEntries.map((doc) => {
        const hasFile = doc.path && doc.path.length > 0;
        const status = hasFile ? 'verified' : 'pending';
        const s = DOC_STATUS[status];
        return (
          <motion.div
            key={doc.key}
            className="dp-doc"
            whileHover={{ borderColor: 'rgba(200,191,176,0.25)' }}
          >
            <div className="dp-doc__top">
              <span className="dp-doc__name">{doc.name}</span>
              <span className={`dp-doc__badge ${s.cls}`}>{s.label}</span>
            </div>
            {hasFile && (
              <span className="dp-doc__expiry" style={{ fontSize: 11, color: 'rgba(200,191,176,0.35)' }}>
                File: {doc.path.split('/').pop()}
              </span>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

function AccountPanel({ driver }) {
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwStatus, setPwStatus] = useState(null); // 'success' | 'error' | null
  const [pwMessage, setPwMessage] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  const handlePasswordReset = useCallback(async () => {
    if (!currentPw || !newPw) {
      setPwStatus('error');
      setPwMessage('Both fields are required');
      return;
    }
    if (newPw.length < 8) {
      setPwStatus('error');
      setPwMessage('New password must be at least 8 characters');
      return;
    }

    setChangingPw(true);
    try {
      const res = await fetch('/api/profile/password', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setPwStatus('success');
        setPwMessage('Password updated successfully');
        setCurrentPw('');
        setNewPw('');
      } else {
        setPwStatus('error');
        setPwMessage(json.message || 'Password update failed');
      }
    } catch (err) {
      setPwStatus('error');
      setPwMessage('Network error — try again');
    } finally {
      setChangingPw(false);
    }
  }, [currentPw, newPw]);

  const handleLogout = useCallback(async () => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch { /* ignore */ }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem('executive_user');
    window.location.href = '/';
  }, []);

  const rows = [
    ['Phone', driver.phone || '—'],
    ['Email', driver.email || '—'],
  ];

  return (
    <div className="dp-detail-list">
      {rows.map(([label, value]) => (
        <div key={label} className="dp-detail-row">
          <span className="dp-detail-row__label">{label}</span>
          <span className="dp-detail-row__value">{value}</span>
        </div>
      ))}

      {/* ── Password Reset Form ── */}
      <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid rgba(200,191,176,0.1)' }}>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', color: 'rgba(200,191,176,0.5)', marginBottom: 12, textTransform: 'uppercase' }}>
          Change Password
        </div>

        <input
          type="password"
          placeholder="Current Password"
          value={currentPw}
          onChange={(e) => setCurrentPw(e.target.value)}
          style={{
            width: '100%', padding: '10px 14px', marginBottom: 8,
            borderRadius: 8, border: '1px solid rgba(200,191,176,0.15)',
            background: 'rgba(20,20,20,0.6)', color: 'rgba(200,191,176,0.85)',
            fontFamily: "'Inter', sans-serif", fontSize: 13, outline: 'none',
          }}
        />
        <input
          type="password"
          placeholder="New Password (min 8 chars)"
          value={newPw}
          onChange={(e) => setNewPw(e.target.value)}
          style={{
            width: '100%', padding: '10px 14px', marginBottom: 10,
            borderRadius: 8, border: '1px solid rgba(200,191,176,0.15)',
            background: 'rgba(20,20,20,0.6)', color: 'rgba(200,191,176,0.85)',
            fontFamily: "'Inter', sans-serif", fontSize: 13, outline: 'none',
          }}
        />

        {pwStatus && (
          <div style={{
            fontSize: 12, marginBottom: 8,
            color: pwStatus === 'success' ? 'rgba(80,200,120,0.8)' : 'rgba(200,100,100,0.8)',
          }}>
            {pwMessage}
          </div>
        )}

        <motion.button
          style={{
            width: '100%', padding: '10px 16px', borderRadius: 8,
            border: '1px solid rgba(200,191,176,0.2)',
            background: 'linear-gradient(135deg, rgba(200,191,176,0.12), rgba(200,191,176,0.06))',
            color: 'rgba(200,191,176,0.8)', fontFamily: "'Inter', sans-serif",
            fontSize: 12, fontWeight: 600, letterSpacing: '0.06em',
            cursor: changingPw ? 'not-allowed' : 'pointer', textTransform: 'uppercase',
            opacity: changingPw ? 0.5 : 1,
          }}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          onClick={handlePasswordReset}
          disabled={changingPw}
        >
          {changingPw ? 'Updating…' : 'Update Password'}
        </motion.button>
      </div>

      {/* ── Sign Out ── */}
      <motion.button
        className="dp-logout-btn"
        whileHover={{ scale: 1.02, borderColor: 'rgba(180,80,80,0.4)' }}
        whileTap={{ scale: 0.96 }}
        onClick={handleLogout}
        style={{ marginTop: 20 }}
      >
        Sign Out
      </motion.button>
    </div>
  );
}
