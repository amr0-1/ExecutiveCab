import { motion } from 'framer-motion';

export default function TopLiveBadge({ etaMinutes, distanceKm }) {
  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-40 pointer-events-none">
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-black/70 backdrop-blur-md border border-white/10 rounded-full px-6 py-3 flex gap-6 text-white text-xs tracking-wide"
      >
        <span>{etaMinutes} min ETA</span>
        <span>{distanceKm} km</span>
      </motion.div>
    </div>
  );
}