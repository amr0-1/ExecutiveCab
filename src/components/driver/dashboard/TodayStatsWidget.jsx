import { motion } from 'framer-motion';
import { formatINR } from '../../../utils/currency';
import './TodayStatsWidget.css';

const CARD_VARIANTS = {
  hidden: { opacity: 0, y: 24, scale: 0.97 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      delay: i * 0.1,
      type: 'spring',
      damping: 24,
      stiffness: 130,
      mass: 1.1,
    },
  }),
};

function StatCard({ icon, label, value, unit, index }) {
  return (
    <motion.div
      className="tsw-card"
      custom={index}
      variants={CARD_VARIANTS}
      initial="hidden"
      animate="visible"
      whileHover={{ scale: 1.03, borderColor: 'rgba(200,191,176,0.3)' }}
      whileTap={{ scale: 0.97 }}
    >
      <div className="tsw-card__icon">{icon}</div>
      <p className="tsw-card__value">
        {value}
        {unit && <span className="tsw-card__unit">{unit}</span>}
      </p>
      <p className="tsw-card__label">{label}</p>
    </motion.div>
  );
}

export default function TodayStatsWidget({ stats = {} }) {
  const {
    earnings = 0,
    trips = 0,
    hoursOnline = 0,
    distanceKm = 0,
    acceptRate = 0,
    avgRating = 0,
  } = stats;

  const cards = [
    {
      icon: '₹',
      label: 'Earnings',
      value: formatINR(earnings).replace('₹', ''),
      unit: '₹',
    },
    { icon: '◈', label: 'Trips', value: String(trips).padStart(2, '0') },
    {
      icon: '◷',
      label: 'Hours Online',
      value: hoursOnline.toFixed(1),
      unit: 'h',
    },
    {
      icon: '⟐',
      label: 'Distance',
      value: distanceKm.toFixed(1),
      unit: 'km',
    },
    {
      icon: '✓',
      label: 'Accept Rate',
      value: acceptRate,
      unit: '%',
    },
    {
      icon: '★',
      label: 'Rating',
      value: avgRating.toFixed(1),
    },
  ];

  return (
    <motion.section
      className="tsw"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <h3 className="tsw__heading">Today</h3>
      <div className="tsw__grid">
        {cards.map((c, i) => (
          <StatCard key={c.label} {...c} index={i} />
        ))}
      </div>
    </motion.section>
  );
}
