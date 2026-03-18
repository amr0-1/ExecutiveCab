import { useState, useCallback, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import './App.css';
import Home                  from './components/Home';
import ExecutiveMap          from './components/ExecutiveMap';
import CommandCenter         from './components/CommandCenter';
import TopLiveBadge          from './components/TopLiveBadge';
import RideCarousel          from './components/RideCarousel';
import MatchingOverlay       from './components/MatchingOverlay';
import ActiveJourneyTracker  from './components/ActiveJourneyTracker';
import DriverInfoSheet       from './components/DriverInfoSheet';
import GlobalNavigationBar   from './components/GlobalNavigationBar';
import UserProfile           from './components/UserProfile';
import DriverOnboarding      from './components/driver/auth/DriverOnboarding';

const DEV_SHOW = false;

// ─── Application-level state machine ─────────────────────────────────────────
//
//  'home'        → boot landing screen (Home.jsx)
//  'discovery'   → user enters pickup / destination (CommandCenter)
//  'estimation'  → route confirmed; show TopLiveBadge + RideCarousel
//  'matching'    → user confirmed a tier; driver search in progress (MatchingOverlay)
//  'active'      → driver matched; live journey tracking (ActiveJourneyTracker)
//                    DriverInfoSheet is toggled via clicking the driver identity strip
//
// All backend values are mocked in local state.
// ─────────────────────────────────────────────────────────────────────────────


function mockEstimate(pickup, dropoff) {
  const seed = ((pickup.length * 7) + (dropoff.length * 13)) % 10;
  return {
    etaMinutes: 4 + seed,
    distanceKm: parseFloat((1.8 + seed * 0.3).toFixed(1)),
  };
}

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  // Phase drives both UI layer visibility and ExecutiveMap rendering mode
  const [phase,        setPhase]        = useState('home');
  const [estimate,     setEstimate]     = useState({ etaMinutes: 8, distanceKm: 2.4 });
  const [tier,         setTier]         = useState(null);
  const [activeDriver, setActiveDriver] = useState(null);
  const [vehicleCoords, setVehicleCoords] = useState({ current: null, next: null });
  const [showDriverInfo, setShowDriverInfo] = useState(false);

  // ── home → discovery ─────────────────────────────────────────────────────
  const handleHomeEnter = useCallback(() => {
    setPhase('discovery');
  }, []);

  // ── discovery → estimation ────────────────────────────────────────────────
  const handleRouteConfirmed = useCallback((pickup, dropoff) => {
    setEstimate(mockEstimate(pickup, dropoff));
    setPhase('estimation');
  }, []);

  // ── estimation → matching ─────────────────────────────────────────────────
  const handleRideConfirmed = useCallback((selectedTier) => {
    setTier(selectedTier);
    setPhase('matching');
  }, []);

  // ── matching → active (driver matched, go straight to live journey)
  const handleDriverMatched = useCallback((driver) => {
    setActiveDriver(driver);
    setShowDriverInfo(false);
    setPhase('active');
  }, []);

  // ── any phase → discovery (full reset)
  const handleCancel = useCallback(() => {
    setShowDriverInfo(false);
    setTier(null);
    setActiveDriver(null);
    setEstimate({ etaMinutes: 8, distanceKm: 2.4 });
    setPhase('discovery');
  }, []);

  // ── Toggle driver info sheet from active ride UI ─────────────────────────
  const handleToggleDriverInfo = useCallback(() => {
    setShowDriverInfo(prev => !prev);
  }, []);

  // ── Driver onboarding state ───────────────────────────────────────────────
  const [showDriverOnboarding, setShowDriverOnboarding] = useState(false);

  // Called after AuthModal succeeds — navigate by role
  const handleAuthSuccess = useCallback((role) => {
    if (role === 'super_admin' || role === 'admin') {
      navigate('/admin');
    } else if (role === 'driver') {
      setShowDriverOnboarding(true);
      navigate('/driver');
    } else {
      navigate('/dashboard');
    }
  }, [navigate]);

  // ── GlobalNavigationBar link handler ─────────────────────────────────────────
  const handleNavigate = useCallback((targetPhase) => {
    setShowDriverInfo(false);
    setTier(null);
    setActiveDriver(null);
    setPhase(targetPhase);
  }, []);

  // Support direct deep-linking into booking flow from other pages (e.g. Dashboard).
  useEffect(() => {
    const targetPhase = location.state?.startPhase;
    if (!targetPhase) return;

    handleNavigate(targetPhase);
    navigate(location.pathname, { replace: true, state: {} });
  }, [location.state, location.pathname, handleNavigate, navigate]);

  if (DEV_SHOW) {
    return null;
  }

  return (
    <div className="app-shell">

      {/* ── Persistent navigation — z:50, naturally hidden under home (z:100) */}
      <GlobalNavigationBar phase={phase} onNavigate={handleNavigate} />

      {/* ── Layer 0 — Full-screen Mapbox canvas ──────────────────────────── */}
      <ExecutiveMap phase={phase} activeDriver={activeDriver} onVehicleMove={setVehicleCoords} />

      {/* ── Cinematic page-transition layer ──────────────────────────────── */}
      {/*                                                                      */}
      {/* Two keyed children inside AnimatePresence:                           */}
      {/*   "home-screen"  — the landing page (covers everything at z:100)    */}
      {/*   "app-ui"       — all booking overlays (z:10)                      */}
      {/*                                                                      */}
      {/* Home manages its own 900 ms CSS exit animation; after that,          */}
      {/* onEnter fires → phase changes → AnimatePresence unmounts the home    */}
      {/* wrapper while simultaneously mounting + animating in the app-ui.    */}
      <AnimatePresence mode="wait">

        {phase === 'home' ? (
          // ── Home screen ─────────────────────────────────────────────────
          // initial/animate kept at opacity:1 so Home's own CSS entrance
          // plays without fighting a competing Framer opacity transition.
          // Only the exit is Framer-driven: a slow easeInOut fade to black
          // that completes the cinematic handoff.
          <motion.div
            key="home-screen"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, pointerEvents: 'none', transition: { duration: 0.8, ease: 'easeInOut' } }}
            style={{ position: 'absolute', inset: 0, zIndex: 100 }}
          >
            <Home onEnter={handleHomeEnter} onAuthSuccess={handleAuthSuccess} />
          </motion.div>

        ) : (
          // ── App booking UI ───────────────────────────────────────────────
          // Incoming page scales imperceptibly from 0.98 → 1 while fading in.
          // All fixed-positioned children (CommandCenter, RideCarousel, etc.)
          // inherit this scale because the parent has an active transform,
          // producing the unified "world expanding into view" entrance.
          <motion.div
            key="app-ui"
            initial={{ scale: 0.98, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            style={{ position: 'absolute', inset: 0, zIndex: 10, pointerEvents: 'none' }}
          >
            <div className="absolute inset-0 pointer-events-none [&>*]:pointer-events-auto h-full w-full">

            {/* ── Phase-specific booking UI ─────────────────────────────── */}
            {phase === 'discovery' && (
              <CommandCenter onRouteConfirmed={handleRouteConfirmed} />
            )}

            {phase === 'estimation' && (
              <>
                <TopLiveBadge
                  etaMinutes={estimate.etaMinutes}
                  distanceKm={estimate.distanceKm}
                />
                <RideCarousel
                  onSelect={setTier}
                  onConfirm={handleRideConfirmed}
                />
              </>
            )}

            {/* ── Driver matching full-screen overlay ──────────────────── */}
            {phase === 'matching' && (
              <MatchingOverlay
                tier={tier}
                onCancel={handleCancel}
                onDriverMatched={handleDriverMatched}
              />
            )}

            {/* ── Active journey bottom banner ──────────────────────────── */}
            <AnimatePresence>
              {phase === 'active' && activeDriver && (
                <ActiveJourneyTracker
                  key="active-journey"
                  driver={activeDriver}
                  tier={tier}
                  onCancel={handleCancel}
                  onDriverTap={handleToggleDriverInfo}
                  currentCoord={vehicleCoords.current}
                  nextCoord={vehicleCoords.next}
                />
              )}
            </AnimatePresence>

            {/* ── Driver info bottom sheet — toggled from active ride ───── */}
            <AnimatePresence>
              {phase === 'active' && showDriverInfo && activeDriver && (
                <DriverInfoSheet
                  driver={activeDriver}
                  onClose={() => setShowDriverInfo(false)}
                />
              )}
            </AnimatePresence>

            {/* ── User profile overlay ────────────────────────────────────────── */}
            <AnimatePresence>
              {phase === 'profile' && (
                <UserProfile onClose={() => handleNavigate('discovery')} />
              )}
            </AnimatePresence>

            

            </div>
          </motion.div>
        )}

      </AnimatePresence>

      {/* ── Driver onboarding overlay (after auth for driver role) ─────── */}
      <AnimatePresence>
        {showDriverOnboarding && (
          <DriverOnboarding
            onComplete={() => setShowDriverOnboarding(false)}
          />
        )}
      </AnimatePresence>

    </div>
  );
}

export default App;