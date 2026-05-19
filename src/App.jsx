import { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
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
import GhostRideConflictModal from './components/GhostRideConflictModal';
import PostRideRating       from './components/PostRideRating';
import CancelConfirmModal   from './components/CancelConfirmModal';
import ComplaintModal       from './components/ComplaintModal';
import { normalizeRole, getUser } from './utils/devAuth';
import useRideStore          from './store/useRideStore';
import socketService         from './services/socketService';

const DEV_SHOW = false;

// ─── Application-level state machine ─────────────────────────────────────────
//
//  'home'        → boot landing screen (Home.jsx)
//  'discovery'   → user enters pickup / destination (CommandCenter)
//  'estimation'  → route confirmed; show TopLiveBadge + RideCarousel
//  'matching'    → driver search in progress (MatchingOverlay)
//  'active'      → driver matched; live journey tracking (ActiveJourneyTracker)
//                    DriverInfoSheet is toggled via clicking the driver identity strip
//
// ─────────────────────────────────────────────────────────────────────────────

function App() {
  const navigate = useNavigate();
  const rideStore = useRideStore();

  // Phase drives both UI layer visibility and ExecutiveMap rendering mode
  const [phase, setPhase] = useState('home');
  const [estimate, setEstimate] = useState({ etaMinutes: 8, distanceKm: 2.4 });
  const [activeDriver, setActiveDriver] = useState(null);
  const [vehicleCoords, setVehicleCoords] = useState({ current: null, next: null });
  const [showDriverInfo, setShowDriverInfo] = useState(false);

  // Route coordinates for API calls
  const [routeData, setRouteData] = useState({
    pickupCoords: null,
    dropoffCoords: null,
    pickupAddress: '',
    dropoffAddress: '',
  });

  // User's current GPS location for map centering
  const [userLocation, setUserLocation] = useState(null);

  // Ref to track if we're currently fetching estimates
  const fetchingEstimates = useRef(false);

  // Map click → reverse geocoded location for CommandCenter
  const [mapSelectedLocation, setMapSelectedLocation] = useState(null);

  // Real route geometry from Directions API
  const [routeGeoJSON, setRouteGeoJSON] = useState(null);

  // Journey leg tracking for 2-leg ride flow
  // 'enroute' → driver heading to pickup | 'arrived' → at pickup | 'inprogress' → heading to destination | 'completed'
  const [journeyLeg, setJourneyLeg] = useState(null);

  // Ghost Ride Conflict Modal state
  const [conflictModal, setConflictModal] = useState({ visible: false, rideId: null });

  // Post-Ride Rating Modal state
  const [showRating, setShowRating] = useState(false);
  const [ratingLoading, setRatingLoading] = useState(false);

  // Cancel Confirmation Modal state
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  // Passenger Complaint Modal state
  const [showComplaint, setShowComplaint] = useState(false);

  // ── Check for active ride on mount (persist state across reloads) ──────────
  useEffect(() => {
    const user = getUser();
    if (user && user.role === 'passenger') {
      rideStore.fetchActiveRide().then((ride) => {
        if (ride) {
          setActiveDriver(ride.driver || null);
          setPhase(ride.driver ? 'active' : 'matching');
        }
      }).catch(() => {
        // No active ride or error - continue normally
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ═══════════════════════════════════════════════════════════════════════════
  //  STRICT UI ROUTING: Socket-driven ridePhase OVERRIDES local UI phase
  //
  //  The Zustand store's ridePhase is the single source of truth for the
  //  ride lifecycle.  This effect ONLY handles reload recovery and forced
  //  state corrections.  The matching → active transition is OWNED by the
  //  MatchingOverlay's onDriverMatched callback (no competing setTimeout).
  // ═══════════════════════════════════════════════════════════════════════════
  useEffect(() => {
    const storePhase = rideStore.ridePhase;

    // ── IDLE: Ride cancelled or auto-cleared — return to discovery ─────────
    if (storePhase === 'idle' && (phase === 'matching' || phase === 'active')) {
      console.log('[App] ridePhase → idle: resetting to discovery');
      setActiveDriver(null);
      setShowDriverInfo(false);
      setJourneyLeg(null);
      setShowRating(false);
      setPhase('discovery');
      return;
    }

    // ── MATCHED: Hydrate driver data ONLY — no phase change here ──────────
    //  The MatchingOverlay's own onDriverMatched fires after its reveal
    //  animation completes, which calls handleDriverMatched → setPhase('active').
    //  This prevents the 1800ms setTimeout race that caused MatchingOverlay
    //  and ActiveJourneyTracker to render simultaneously.
    if (storePhase === 'matched') {
      const driver = rideStore.matchedDriver;
      if (driver) {
        setActiveDriver(driver);
        setShowDriverInfo(false);
      }
      // Reload recovery: if we're NOT on the matching screen (e.g., hard
      // page refresh), skip the animation and jump straight to active.
      if (phase !== 'matching' && phase !== 'active') {
        console.log('[App] ridePhase → matched (reload recovery): jumping to active');
        setPhase('active');
      }
      return;
    }

    // ── ACTIVE: Force UI catch-up if socket pushed status past matched ─────
    if (storePhase === 'active' && phase !== 'active' && phase !== 'home' && phase !== 'discovery' && phase !== 'estimation') {
      console.log('[App] ridePhase → active: forcing phase to active');
      const driver = rideStore.matchedDriver;
      if (driver) setActiveDriver(driver);
      setPhase('active');
      return;
    }

    // ── COMPLETED: Show rating regardless of current UI phase ──────────────
    if (storePhase === 'completed') {
      console.log('[App] ridePhase → completed: showing rating');
      setShowRating(true);
    }
  }, [rideStore.ridePhase, rideStore.matchedDriver, phase]);

  // ── home → discovery ─────────────────────────────────────────────────────
  const handleHomeEnter = useCallback(() => {
    setPhase('discovery');
  }, []);

  // ── Handle GPS location update from CommandCenter ──────────────────────────
  const handleLocationUpdate = useCallback((coords) => {
    setUserLocation(coords);
  }, []);

  // ── discovery → estimation ────────────────────────────────────────────────
  const handleRouteConfirmed = useCallback(async (pickup, dropoff, pickupCoords, dropoffCoords) => {
    // Store route data with real coordinates
    setRouteData({
      pickupCoords: pickupCoords || null,
      dropoffCoords: dropoffCoords || null,
      pickupAddress: pickup,
      dropoffAddress: dropoff,
    });

    // Clear map click marker
    setMapSelectedLocation(null);

    // If we have both coordinates, fetch real estimates from API
    if (pickupCoords && dropoffCoords && !fetchingEstimates.current) {
      fetchingEstimates.current = true;

      try {
        const estimatesData = await rideStore.getFareEstimate(pickupCoords, dropoffCoords);
        setEstimate({
          etaMinutes: estimatesData.estimated_duration_mins,
          distanceKm: estimatesData.distance_km,
        });

        // Store Directions API route geometry for map rendering
        if (estimatesData.route_geometry?.coordinates) {
          setRouteGeoJSON(estimatesData.route_geometry.coordinates);
        }
      } catch {
        // Fallback to simple estimate based on address length (legacy behavior)
        const seed = ((pickup.length * 7) + (dropoff.length * 13)) % 10;
        setEstimate({
          etaMinutes: 4 + seed,
          distanceKm: parseFloat((1.8 + seed * 0.3).toFixed(1)),
        });
      } finally {
        fetchingEstimates.current = false;
      }
    } else if (pickupCoords && !dropoffCoords && !fetchingEstimates.current) {
      // Have pickup but no dropoff — use a mock offset for now
      fetchingEstimates.current = true;
      const mockDropoffCoords = [
        pickupCoords[0] + 0.02 + (Math.random() * 0.02),
        pickupCoords[1] - 0.01 + (Math.random() * 0.01),
      ];
      setRouteData((prev) => ({ ...prev, dropoffCoords: mockDropoffCoords }));

      try {
        const estimatesData = await rideStore.getFareEstimate(pickupCoords, mockDropoffCoords);
        setEstimate({
          etaMinutes: estimatesData.estimated_duration_mins,
          distanceKm: estimatesData.distance_km,
        });
        if (estimatesData.route_geometry?.coordinates) {
          setRouteGeoJSON(estimatesData.route_geometry.coordinates);
        }
      } catch {
        const seed = ((pickup.length * 7) + (dropoff.length * 13)) % 10;
        setEstimate({
          etaMinutes: 4 + seed,
          distanceKm: parseFloat((1.8 + seed * 0.3).toFixed(1)),
        });
      } finally {
        fetchingEstimates.current = false;
      }
    } else {
      // Fallback when no GPS coordinates
      const seed = ((pickup.length * 7) + (dropoff.length * 13)) % 10;
      setEstimate({
        etaMinutes: 4 + seed,
        distanceKm: parseFloat((1.8 + seed * 0.3).toFixed(1)),
      });
    }

    setPhase('estimation');
  }, [rideStore]);

  // ── estimation → matching ─────────────────────────────────────────────────
  const handleRideConfirmed = useCallback(async () => {
    setPhase('matching');

    // Default to admin center if coords are missing (allows testing without map click)
    const fallbackCoords = [70.793228, 22.303894]; // Rajkot
    const pickupCoords = routeData.pickupCoords || fallbackCoords;
    const dropoffCoords = routeData.dropoffCoords || fallbackCoords;

    try {
      await rideStore.requestRide({
        pickup: {
          type: 'Point',
          coordinates: pickupCoords,
        },
        dropoff: {
          type: 'Point',
          coordinates: dropoffCoords,
        },
        pickup_address: routeData.pickupAddress || 'Passenger Location',
        dropoff_address: routeData.dropoffAddress || 'Passenger Destination',
      });
    } catch (err) {
      console.error('Failed to request ride:', err);
      // If 409 conflict, show the escape modal and return to estimation
      if (err?.isConflict) {
        setConflictModal({ visible: true, rideId: err.activeRideId });
        setPhase('estimation');
        return;
      }
      // Continue with matching - the overlay will handle timeout/errors
    }
  }, [routeData, rideStore]);

  // ── Handle 409 conflict from RideCarousel ───────────────────────────────
  const handleConflict = useCallback((activeRideId) => {
    setConflictModal({ visible: true, rideId: activeRideId });
    setPhase('estimation');
  }, []);

  // ── Close conflict modal ────────────────────────────────────────────────
  const handleCloseConflictModal = useCallback(() => {
    setConflictModal({ visible: false, rideId: null });
  }, []);

  // ── matching → active (driver matched, go straight to live journey)
  const handleDriverMatched = useCallback((driver) => {
    setActiveDriver(driver);
    setShowDriverInfo(false);
    setPhase('active');
  }, []);

  // ── any phase → discovery (full reset)
  const handleCancel = useCallback(async () => {
    // Cancel ride via API if we have an active ride
    if (rideStore.activeRide) {
      try {
        await rideStore.cancelRide(rideStore.activeRide._id, 'Cancelled by passenger');
      } catch (err) {
        console.error('Failed to cancel ride:', err);
      }
    }

    setShowDriverInfo(false);
    setActiveDriver(null);
    setEstimate({ etaMinutes: 8, distanceKm: 2.4 });
    setRouteData({
      pickupCoords: null,
      dropoffCoords: null,
      pickupAddress: '',
      dropoffAddress: '',
    });
    setRouteGeoJSON(null);
    setMapSelectedLocation(null);
    setJourneyLeg(null);
    rideStore.clearBookingLocations?.();
    setPhase('discovery');
  }, [rideStore]);

  // ── Handle map click → update CommandCenter input ──────────────────────────
  const handleMapClick = useCallback((data) => {
    setMapSelectedLocation(data);
  }, []);

  // ── Socket.io lifecycle — connect on auth, disconnect on logout ────────────
  useEffect(() => {
    const user = getUser();
    if (user) {
      socketService.connect();
    }
    return () => socketService.disconnect();
  }, []);

  // ── Rating is now handled by the ridePhase sync useEffect above ──────────
  // The Zustand store sets ridePhase='completed' on ride:status-change,
  // which triggers the rating modal via the phase override effect.
  // No direct socket listener is needed here — prevents double-registration.

  // ── Rating handlers ─────────────────────────────────────────────────────
  const handleRatingSubmit = useCallback(async ({ score, comment }) => {
    if (!rideStore.activeRide) return;
    setRatingLoading(true);
    try {
      await rideStore.submitRideRating(rideStore.activeRide._id, score, comment);
      setShowRating(false);
      // Reset to discovery phase
      handleCancel();
    } catch (err) {
      console.error('Failed to submit rating:', err);
    } finally {
      setRatingLoading(false);
    }
  }, [rideStore.activeRide, rideStore]);

  const handleRatingSkip = useCallback(() => {
    setShowRating(false);
    // Reset to discovery phase
    handleCancel();
  }, []);

  // ── Toggle driver info sheet from active ride UI ─────────────────────────
  const handleToggleDriverInfo = useCallback(() => {
    setShowDriverInfo(prev => !prev);
  }, []);

  // ── Driver onboarding state ───────────────────────────────────────────────
  const [showDriverOnboarding, setShowDriverOnboarding] = useState(false);

  // Called after AuthModal succeeds — navigate by role
  const handleAuthSuccess = useCallback((role) => {
    const normalizedRole = normalizeRole(role);

    if (normalizedRole === 'super_admin' || normalizedRole === 'admin') {
      navigate('/admin');
    } else if (normalizedRole === 'driver') {
      navigate('/driver');
    } else {
      // Passenger login → transition directly into the ride-booking interface
      setPhase('discovery');
    }
  }, [navigate]);

  // ── Launch driver onboarding independently from the footer ────────────────
  const handleLaunchDriverOnboarding = useCallback(() => {
    setShowDriverOnboarding(true);
  }, []);

  // ── GlobalNavigationBar link handler ─────────────────────────────────────────
  const handleNavigate = useCallback((targetPhase) => {
    setShowDriverInfo(false);
    setActiveDriver(null);
    setPhase(targetPhase);
  }, []);

  if (DEV_SHOW) {
    return null;
  }

  return (
    <div className="app-shell">

      {/* ── Persistent navigation — z:50, naturally hidden under home (z:100) */}
      <GlobalNavigationBar phase={phase} onNavigate={handleNavigate} />

      {/* ── Layer 0 — Full-screen Mapbox canvas ──────────────────────────── */}
      <ExecutiveMap
        phase={phase}
        activeDriver={activeDriver}
        onVehicleMove={setVehicleCoords}
        userLocation={userLocation}
        onMapClick={handleMapClick}
        routeCoords={routeGeoJSON}
        pickupCoords={routeData.pickupCoords}
        dropoffCoords={routeData.dropoffCoords}
        onJourneyLegChange={setJourneyLeg}
      />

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
            <Home
              onEnter={handleHomeEnter}
              onAuthSuccess={handleAuthSuccess}
              onLaunchDriverOnboarding={handleLaunchDriverOnboarding}
            />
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
            <div className="absolute inset-0 h-full w-full" style={{ pointerEvents: 'none' }}>

            {/* ── Phase-specific booking UI ─────────────────────────────── */}
            {phase === 'discovery' && (
              <CommandCenter
                onRouteConfirmed={handleRouteConfirmed}
                onLocationUpdate={handleLocationUpdate}
                mapSelectedLocation={mapSelectedLocation}
              />
            )}

            {phase === 'estimation' && (
              <>
                <TopLiveBadge
                  etaMinutes={estimate.etaMinutes}
                  distanceKm={estimate.distanceKm}
                />
                <RideCarousel
                  estimates={rideStore.estimates?.estimates}
                  onConfirm={handleRideConfirmed}
                  onConflict={handleConflict}
                />
              </>
            )}

            {/* ── Driver matching full-screen overlay ──────────────────── */}
            {phase === 'matching' && (
              <MatchingOverlay
                rideId={rideStore.activeRide?._id}
                onCancel={handleCancel}
                onDriverMatched={handleDriverMatched}
              />
            )}

            {/* ── Active journey bottom banner ──────────────────────────── */}
            {/* Guarded by BOTH local phase AND Zustand ridePhase to prevent  */}
            {/* leaking into the 'completed' state (where PostRideRating owns */}
            {/* the screen).                                                 */}
            <AnimatePresence>
              {phase === 'active' && activeDriver && rideStore.ridePhase !== 'completed' && rideStore.ridePhase !== 'idle' && (
                <ActiveJourneyTracker
                  key="active-journey"
                  driver={activeDriver}
                  onCancel={() => setShowCancelConfirm(true)}
                  onDriverTap={handleToggleDriverInfo}
                  currentCoord={vehicleCoords.current}
                  nextCoord={vehicleCoords.next}
                  remainingEtaSec={vehicleCoords.remainingEtaSec}
                  journeyLeg={journeyLeg}
                />
              )}
            </AnimatePresence>

            {/* ── Driver info bottom sheet — toggled from active ride ───── */}
            <AnimatePresence>
              {phase === 'active' && showDriverInfo && activeDriver && (
                <DriverInfoSheet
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

      {/* ── Ghost Ride Conflict Modal ──────────────────────────────────── */}
      <GhostRideConflictModal
        visible={conflictModal.visible}
        rideId={conflictModal.rideId}
        onClose={handleCloseConflictModal}
      />

      {/* ════════════════════════════════════════════════════════════════
          HIGH Z-INDEX MODAL LAYER (Ensures UI is never buried by Map)
          ════════════════════════════════════════════════════════════════ */}
      <div style={{ position: 'relative', zIndex: 999999 }}>
        
        {/* ── Post-Ride Rating Modal ──────────────────────────────────── */}
        {/* Fix: Bind directly to rideStore.showRating to prevent sync issues */}
        <PostRideRating
          visible={rideStore.showRating && rideStore.ridePhase === 'completed'}
          driver={activeDriver}
          ride={rideStore.activeRide}
          onSubmit={handleRatingSubmit}
          onSkip={handleRatingSkip}
          loading={ratingLoading}
        />

        {/* ── Passenger Complaint Modal ───────────────────────────────── */}
        <AnimatePresence>
          {showComplaint && (
            <ComplaintModal 
              open={showComplaint} 
              onClose={() => setShowComplaint(false)} 
              rideId={rideStore.activeRide?._id}
            />
          )}
        </AnimatePresence>

        {/* ── Floating Emergency / Report Button ──────────────────────── */}
        {/* Fix: Kept visible during BOTH 'active' and 'completed' phases so 
            user can report an issue after arriving. */}
        <AnimatePresence>
          {(phase === 'active' || rideStore.ridePhase === 'completed') && (
            <motion.button
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowComplaint(true)}
              style={{
                position: 'fixed', top: '90px', right: '20px',
                backgroundColor: '#0a0a0a', border: '1px solid #333',
                color: '#fff', padding: '10px 18px', borderRadius: '30px',
                boxShadow: '0 8px 24px rgba(0,0,0,0.8)', fontFamily: 'monospace',
                fontSize: '0.85rem', fontWeight: 'bold', letterSpacing: '1px',
                display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer'
              }}
            >
              <span style={{ color: '#ff4444', fontSize: '1.2rem' }}>•</span>
              REPORT ISSUE
            </motion.button>
          )}
        </AnimatePresence>

        {/* ── Cancel Confirmation Modal ──────────────────────────────── */}
        <CancelConfirmModal
          visible={showCancelConfirm}
          onConfirm={handleCancel}
          onCancel={() => setShowCancelConfirm(false)}
          loading={false}
        />
      </div>

    </div>
  );
}

export default App;