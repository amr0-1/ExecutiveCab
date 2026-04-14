import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { formatINR } from '../../../utils/currency';
import './RideHistory.css';

const MONO = { fontFamily: "'JetBrains Mono', monospace" };

const STAGGER = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.05 } },
};

const ROW = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', damping: 24, stiffness: 130, mass: 1 },
  },
};

const STATUS_MAP = {
  completed: { label: 'Completed', className: 'rh-badge--completed' },
  cancelled: { label: 'Cancelled', className: 'rh-badge--cancelled' },
  'no-show': { label: 'No-Show', className: 'rh-badge--noshow' },
};

export default function RideHistory() {
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchRides() {
      try {
        const token = localStorage.getItem('executive_token');
        const res = await fetch('/api/rides/history', {
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          }
        });
        const json = await res.json();
        if (res.ok && json.success) {
          setRides(json.rides || []);
        } else {
          console.error('Failed to fetch ride history:', json.message);
        }
      } catch (err) {
        console.error('Ride history error:', err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchRides();
  }, []);

  if (loading) {
    return <div style={{ color: '#fff', padding: 20 }}>Loading ride history...</div>;
  }

  return (
    <motion.section
      className="rh"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <h3 className="rh__heading">Ride History</h3>

      {rides.length === 0 ? (
        <div style={{ color: '#888', padding: '20px 0' }}>No rides found.</div>
      ) : (
        <motion.table
          className="rh__table"
          variants={STAGGER}
          initial="hidden"
          animate="visible"
        >
          <thead>
            <tr>
              <th>Ride ID</th>
              <th>Date</th>
              <th>Route</th>
              <th>Distance</th>
              <th>Status</th>
              <th>Fare</th>
            </tr>
          </thead>
          <tbody>
            {rides.map((ride) => {
              const s = STATUS_MAP[ride.status] || STATUS_MAP.completed;
              const dateObj = new Date(ride.createdAt);
              const dateStr = dateObj.toISOString().split('T')[0];
              const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              
              return (
                <motion.tr
                  key={ride._id}
                  className="rh__row"
                  variants={ROW}
                  whileHover={{ x: 2 }}
                >
                  <td><span className="rh__cell-id" style={MONO}>{ride._id.slice(-6).toUpperCase()}</span></td>
                  <td><span className="rh__cell-date">{dateStr} {timeStr}</span></td>
                  <td>
                    <div className="rh__cell-route">
                      <div className="rh__cell-dot rh__cell-dot--pickup" />
                      <span className="rh__cell-location" title={ride.pickup_address}>{ride.pickup_address?.split(',')[0] || 'Pickup'}</span>
                      <span className="rh__cell-arrow">→</span>
                      <div className="rh__cell-dot rh__cell-dot--drop" />
                      <span className="rh__cell-location" title={ride.dropoff_address}>{ride.dropoff_address?.split(',')[0] || 'Dropoff'}</span>
                    </div>
                  </td>
                  <td><span className="rh__cell-distance" style={MONO}>{((ride.distance_meters || 0) / 1000).toFixed(1)} km</span></td>
                  <td><span className={`rh-badge ${s.className}`}>{s.label}</span></td>
                  <td><span className="rh__cell-fare" style={MONO}>{formatINR(ride.estimated_fare || ride.final_fare || 0)}</span></td>
                </motion.tr>
              );
            })}
          </tbody>
        </motion.table>
      )}
    </motion.section>
  );
}
