import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import DriverSidebar from './DriverSidebar';
import TodayStatsWidget from './TodayStatsWidget';
import DriverEarnings from './DriverEarnings';
import RideHistory from './RideHistory';
import DriverProfile from './DriverProfile';
import RideRequestSheet from '../ride/RideRequestSheet';
import DriverMap from '../map/DriverMap';
import socketService from '../../../services/socketService';
import { getUser } from '../../../utils/devAuth';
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

function bearingBetween([lng1, lat1], [lng2, lat2]) {
  const toRad = (v) => (v * Math.PI) / 180;
  const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export default function DriverDashboard() {
  const [isOnline, setIsOnline] = useState(false);
  const [activeTab, setActiveTab] = useState('home');
  const watchIdRef = useRef(null);
  const previousCoordsRef = useRef(null);

  useEffect(() => {
    const user = getUser();
    if (user) {
      socketService.connect();
    }

    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      socketService.disconnect();
    };
  }, []);

  const handleToggleOnline = useCallback((next) => {
    setIsOnline(next);
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) return undefined;

    if (!isOnline) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      previousCoordsRef.current = null;
      return undefined;
    }

    const pushLocation = (position) => {
      const coords = [position.coords.longitude, position.coords.latitude];
      const heading = previousCoordsRef.current
        ? bearingBetween(previousCoordsRef.current, coords)
        : position.coords.heading ?? 0;

      previousCoordsRef.current = coords;
      socketService.emitDriverLocation({
        coordinates: coords,
        heading,
        timestamp: Date.now(),
      });
    };

    navigator.geolocation.getCurrentPosition(
      pushLocation,
      () => {},
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 },
    );

    watchIdRef.current = navigator.geolocation.watchPosition(
      pushLocation,
      (error) => {
        console.warn('[DriverDashboard] location watch failed:', error.message);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 },
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [isOnline]);

  return (
    <div className="dd">
      {/* ── Pane 1: Sidebar ── */}
      <DriverSidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isOnline={isOnline}
        onToggle={handleToggleOnline}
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
