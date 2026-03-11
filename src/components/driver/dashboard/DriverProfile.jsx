import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './DriverProfile.css';

const HEAVY_SPRING = { damping: 24, stiffness: 130, mass: 1.2 };

const MOCK_DRIVER = {
  name: 'Rajesh Kumar',
  phone: '+91 98765 43210',
  email: 'rajesh.k@executiveride.in',
  license: 'DL-0420110012345',
  licenseExpiry: '2028-11-15',
  badge: 'DRV-4091',
  joined: '2024-06-12',
  rating: 4.87,
  totalTrips: 2340,
  vehicle: {
    make: 'Toyota',
    model: 'Camry Hybrid',
    year: 2024,
    color: 'Platinum White Pearl',
    plate: 'DL 01 AB 1234',
    vin: 'JTDBR...7820',
  },
  documents: [
    { name: 'Driving License', status: 'verified', expiry: '2028-11-15' },
    { name: 'Vehicle Registration', status: 'verified', expiry: '2027-03-20' },
    { name: 'Insurance Policy', status: 'expiring', expiry: '2026-04-01' },
    { name: 'PAN Card', status: 'verified', expiry: null },
    { name: 'Aadhaar Card', status: 'verified', expiry: null },
  ],
};

const DOC_STATUS = {
  verified: { label: 'Verified', cls: 'dp-doc--verified' },
  expiring: { label: 'Expiring Soon', cls: 'dp-doc--expiring' },
  pending: { label: 'Pending', cls: 'dp-doc--pending' },
  rejected: { label: 'Rejected', cls: 'dp-doc--rejected' },
};

export default function DriverProfile() {
  const [tab, setTab] = useState('vehicle');
  const d = MOCK_DRIVER;
  const tabs = ['vehicle', 'documents', 'account'];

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
        <div className="dp-card__badge">{d.badge}</div>

        {/* Name */}
        <h2 className="dp-card__name">{d.name}</h2>

        {/* Stats row */}
        <div className="dp-card__stats">
          <div className="dp-card__stat">
            <span className="dp-card__stat-val">{d.rating}</span>
            <span className="dp-card__stat-lbl">Rating</span>
          </div>
          <div className="dp-card__stat-divider" />
          <div className="dp-card__stat">
            <span className="dp-card__stat-val">
              {d.totalTrips.toLocaleString('en-IN')}
            </span>
            <span className="dp-card__stat-lbl">Trips</span>
          </div>
          <div className="dp-card__stat-divider" />
          <div className="dp-card__stat">
            <span className="dp-card__stat-val">{d.joined}</span>
            <span className="dp-card__stat-lbl">Since</span>
          </div>
        </div>

        {/* License strip */}
        <div className="dp-card__license">
          <span className="dp-card__license-lbl">LICENSE</span>
          <span className="dp-card__license-val">{d.license}</span>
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
            <VehiclePanel v={d.vehicle} />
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
            <DocumentsPanel docs={d.documents} />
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
            <AccountPanel d={d} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

/* ── Sub-panels ── */

function VehiclePanel({ v }) {
  const rows = [
    ['Make', v.make],
    ['Model', v.model],
    ['Year', v.year],
    ['Color', v.color],
    ['Plate', v.plate],
    ['VIN', v.vin],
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

function DocumentsPanel({ docs }) {
  return (
    <div className="dp-doc-list">
      {docs.map((doc) => {
        const s = DOC_STATUS[doc.status] || DOC_STATUS.pending;
        return (
          <motion.div
            key={doc.name}
            className="dp-doc"
            whileHover={{ borderColor: 'rgba(200,191,176,0.25)' }}
          >
            <div className="dp-doc__top">
              <span className="dp-doc__name">{doc.name}</span>
              <span className={`dp-doc__badge ${s.cls}`}>{s.label}</span>
            </div>
            {doc.expiry && (
              <span className="dp-doc__expiry">Expires {doc.expiry}</span>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

function AccountPanel({ d }) {
  const rows = [
    ['Phone', d.phone],
    ['Email', d.email],
    ['Badge ID', d.badge],
    ['Joined', d.joined],
  ];
  return (
    <div className="dp-detail-list">
      {rows.map(([label, value]) => (
        <div key={label} className="dp-detail-row">
          <span className="dp-detail-row__label">{label}</span>
          <span className="dp-detail-row__value">{value}</span>
        </div>
      ))}
      <motion.button
        className="dp-logout-btn"
        whileHover={{ scale: 1.02, borderColor: 'rgba(180,80,80,0.4)' }}
        whileTap={{ scale: 0.96 }}
      >
        Sign Out
      </motion.button>
    </div>
  );
}
