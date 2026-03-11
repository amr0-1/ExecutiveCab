import { motion } from 'framer-motion';
import { formatINR } from '../../../utils/currency';
import './RideHistory.css';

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

const MOCK_RIDES = [
  { id: 'R-4091', date: '2026-03-10', time: '14:22', pickup: 'Connaught Place', drop: 'IGI T3', fare: 1480, distance: 18.2, status: 'completed' },
  { id: 'R-4090', date: '2026-03-10', time: '11:05', pickup: 'Hauz Khas', drop: 'Cyber Hub', fare: 920, distance: 12.6, status: 'completed' },
  { id: 'R-4089', date: '2026-03-10', time: '09:30', pickup: 'Saket', drop: 'Nehru Place', fare: 480, distance: 5.4, status: 'completed' },
  { id: 'R-4088', date: '2026-03-09', time: '22:15', pickup: 'Vasant Kunj', drop: 'Dwarka Sec 21', fare: 760, distance: 11.0, status: 'cancelled' },
  { id: 'R-4087', date: '2026-03-09', time: '19:40', pickup: 'Khan Market', drop: 'Lajpat Nagar', fare: 350, distance: 4.1, status: 'completed' },
  { id: 'R-4086', date: '2026-03-09', time: '16:00', pickup: 'Rajouri Garden', drop: 'Pitampura', fare: 620, distance: 9.8, status: 'no-show' },
  { id: 'R-4085', date: '2026-03-08', time: '13:10', pickup: 'Janakpuri', drop: 'India Gate', fare: 1120, distance: 16.3, status: 'completed' },
  { id: 'R-4084', date: '2026-03-08', time: '08:45', pickup: 'Rohini', drop: 'Kashmere Gate', fare: 540, distance: 7.2, status: 'completed' },
];

export default function RideHistory() {
  return (
    <motion.section
      className="rh"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <h3 className="rh__heading">Ride History</h3>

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
          {MOCK_RIDES.map((ride) => {
            const s = STATUS_MAP[ride.status] || STATUS_MAP.completed;
            return (
              <motion.tr
                key={ride.id}
                className="rh__row"
                variants={ROW}
                whileHover={{ x: 2 }}
              >
                <td><span className="rh__cell-id">{ride.id}</span></td>
                <td><span className="rh__cell-date">{ride.date} {ride.time}</span></td>
                <td>
                  <div className="rh__cell-route">
                    <div className="rh__cell-dot rh__cell-dot--pickup" />
                    <span className="rh__cell-location">{ride.pickup}</span>
                    <span className="rh__cell-arrow">→</span>
                    <div className="rh__cell-dot rh__cell-dot--drop" />
                    <span className="rh__cell-location">{ride.drop}</span>
                  </div>
                </td>
                <td><span className="rh__cell-distance">{ride.distance} km</span></td>
                <td><span className={`rh-badge ${s.className}`}>{s.label}</span></td>
                <td><span className="rh__cell-fare">{formatINR(ride.fare)}</span></td>
              </motion.tr>
            );
          })}
        </tbody>
      </motion.table>
    </motion.section>
  );
}
