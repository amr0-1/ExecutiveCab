import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import DriverSidebar from './DriverSidebar';
import TodayStatsWidget from './TodayStatsWidget';
import DriverEarnings from './DriverEarnings';
import RideHistory from './RideHistory';
import DriverProfile from './DriverProfile';
import RideRequestSheet from '../ride/RideRequestSheet';
import DriverMap from '../map/DriverMap';
import './DriverDashboard.css';

const HEAVY_SPRING = { damping: 24, stiffness: 130, mass: 1.2 };

const MOCK_STATS = {
  earnings: 3424,
  trips: 12,
  hoursOnline: 6.4,
  distanceKm: 87.3,
  acceptRate: 94,
  avgRating: 4.87,
};

export default function DriverDashboard() {
  const [isOnline, setIsOnline] = useState(false);
  const [activeTab, setActiveTab] = useState('home');

  return (
    <div className="dd">
      {/* ── Pane 1: Sidebar ── */}
      <DriverSidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isOnline={isOnline}
        onToggle={setIsOnline}
      />

      {/* ── Pane 2: Scrollable Content Panel (450px) ── */}
      <div className="dd__content-pane">
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              key="home"
              className="dd__section"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ type: 'spring', ...HEAVY_SPRING }}
            >
              <TodayStatsWidget stats={MOCK_STATS} />
            </motion.div>
          )}
          {activeTab === 'earnings' && (
            <motion.div
              key="earnings"
              className="dd__section"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ type: 'spring', ...HEAVY_SPRING }}
            >
              <DriverEarnings />
            </motion.div>
          )}
          {activeTab === 'rides' && (
            <motion.div
              key="rides"
              className="dd__section"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ type: 'spring', ...HEAVY_SPRING }}
            >
              <RideHistory />
            </motion.div>
          )}
          {activeTab === 'profile' && (
            <motion.div
              key="profile"
              className="dd__section"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ type: 'spring', ...HEAVY_SPRING }}
            >
              <DriverProfile />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Pane 3: Map (fills remaining space) ── */}
      <div className="dd__map-pane">
        <DriverMap />

        {/* Floating overlays inside the map pane */}
        {activeTab === 'request' && (
          <RideRequestSheet
            request={{
              passengerName: 'Arjun Mehta',
              passengerRating: 4.9,
              pickup: 'Connaught Place, Gate 4',
              dropoff: 'IGI Airport Terminal 3',
              distance: '18.2 km',
              duration: '32 min',
              fare: 1480,
            }}
            onAccept={() => setActiveTab('home')}
            onReject={() => setActiveTab('home')}
          />
        )}
      </div>

      {/* Grain texture overlay */}
      <div className="dd__grain" />
    </div>
  );
}
