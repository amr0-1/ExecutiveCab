import { useState, useCallback, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { formatINR } from '../utils/currency';
import { rideBookingSchema } from '../utils/validationSchemas';
import { FieldError } from './FormComponents';
import { getUser } from '../utils/devAuth';
import { rideActions } from '../store/useRideStore';

// ─── Design-system font stacks ───────────────────────────────────────────────
const FONT_MONO = "'JetBrains Mono', 'SF Mono', 'Fira Code', monospace";
const FONT_SANS = "system-ui, 'Helvetica Neue', Arial, sans-serif";

// ─── Inline style tokens – "Vantablack & Machined Metal" ─────────────────────
const S = {
  // Outer positioner: pins sheet to bottom-center, constrains width
  anchor: {
    position:        'fixed',
    bottom:          32,
    left:            '50%',
    transform:       'translateX(-50%)',
    width:           '92%',
    maxWidth:        420,
    zIndex:          50,
    pointerEvents:   'none',   // pass clicks through to map; card re-enables
    boxSizing:       'border-box',
  },

  // Smoked-glass card
  sheet: {
    pointerEvents:   'auto',
    backgroundColor: 'rgba(10, 10, 10, 0.65)',
    backdropFilter:  'blur(24px)',
    WebkitBackdropFilter: 'blur(24px)',
    border:          '1px solid rgba(255, 255, 255, 0.15)',
    borderRadius:    24,
    padding:         '20px 20px 24px',
    display:         'flex',
    flexDirection:   'column',
    gap:             14,
  },

  handleWrap: {
    display:         'flex',
    flexDirection:   'column',
    alignItems:      'center',
    gap:             6,
    cursor:          'pointer',
    paddingBottom:   2,
    userSelect:      'none',
    WebkitUserSelect:'none',
  },

  handle: {
    width:           36,
    height:          4,
    borderRadius:    999,
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
  },

  sectionLabel: {
    fontFamily:      FONT_SANS,
    fontSize:        10,
    fontWeight:      600,
    letterSpacing:   '0.14em',
    textTransform:   'uppercase',
    color:           'rgba(200, 191, 176, 0.50)',
    paddingLeft:     16,
    marginBottom:    2,
  },

  inputRow: {
    display:         'flex',
    alignItems:      'center',
    gap:             10,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    borderRadius:    999,
    padding:         '13px 18px',
    border:          '1px solid rgba(255, 255, 255, 0.07)',
  },

  inputDot: (color) => ({
    width:           8,
    height:          8,
    borderRadius:    '50%',
    backgroundColor: color,
    flexShrink:      0,
  }),

  input: {
    flex:            1,
    background:      'transparent',
    color:           '#ffffff',
    fontFamily:      FONT_SANS,
    fontSize:        14,
    fontWeight:      400,
    letterSpacing:   '0.01em',
    caretColor:      'rgba(200, 191, 176, 0.85)',
  },

  locateBtn: {
    display:         'flex',
    alignItems:      'center',
    justifyContent:  'center',
    width:           32,
    height:          32,
    borderRadius:    '50%',
    backgroundColor: 'rgba(201, 169, 110, 0.15)',
    border:          '1px solid rgba(201, 169, 110, 0.3)',
    cursor:          'pointer',
    flexShrink:      0,
    transition:      'all 0.2s ease',
  },

  locateBtnActive: {
    backgroundColor: 'rgba(201, 169, 110, 0.25)',
    border:          '1px solid rgba(201, 169, 110, 0.5)',
    boxShadow:       '0 0 12px rgba(201, 169, 110, 0.3)',
  },

  divider: {
    height:          1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    margin:          '2px 0',
  },

  metaRow: {
    display:         'flex',
    justifyContent:  'space-between',
    alignItems:      'center',
    padding:         '4px 2px',
  },

  metaItem: {
    flex:            1,
    display:         'flex',
    flexDirection:   'column',
    alignItems:      'center',
    gap:             3,
  },

  metaValue: {
    fontFamily:      FONT_MONO,
    fontSize:        16,
    fontWeight:      600,
    color:           'rgba(255,255,255,0.92)',
    letterSpacing:   '-0.02em',
  },

  metaLabel: {
    fontFamily:      FONT_SANS,
    fontSize:        9,
    fontWeight:      500,
    letterSpacing:   '0.12em',
    textTransform:   'uppercase',
    color:           'rgba(255,255,255,0.28)',
  },

  metaDivider: {
    width:           1,
    alignSelf:       'stretch',
    backgroundColor: 'rgba(255,255,255,0.10)',
    margin:          '4px 0',
  },

  confirmBtn: {
    width:           '100%',
    padding:         '15px 24px',
    borderRadius:    999,
    background:      'linear-gradient(135deg, #c0b7a9 0%, #a8a091 40%, #b8b0a4 70%, #ccc3b5 100%)',
    color:           '#0a0a0a',
    fontFamily:      FONT_SANS,
    fontSize:        14,
    fontWeight:      700,
    letterSpacing:   '0.08em',
    textTransform:   'uppercase',
    textAlign:       'center',
    boxShadow:       '0 2px 14px rgba(200, 191, 176, 0.14), inset 0 1px 0 rgba(255,255,255,0.22)',
    userSelect:      'none',
    WebkitUserSelect:'none',
  },

  gpsIndicator: {
    display:         'flex',
    alignItems:      'center',
    gap:             6,
    padding:         '6px 12px',
    backgroundColor: 'rgba(201, 169, 110, 0.1)',
    borderRadius:    8,
    marginTop:       -6,
  },

  gpsDot: {
    width:           6,
    height:          6,
    borderRadius:    '50%',
    backgroundColor: '#4ADE80',
    boxShadow:       '0 0 8px rgba(74, 222, 128, 0.6)',
    animation:       'pulse 2s infinite',
  },

  gpsText: {
    fontFamily:      FONT_MONO,
    fontSize:        10,
    color:           'rgba(255, 255, 255, 0.6)',
    letterSpacing:   '0.05em',
  },
};

// ─── Spring presets ──────────────────────────────────────────────────────────
const SPRING_SHEET = { type: 'spring', damping: 25, stiffness: 120, mass: 1.2 };
const SPRING_BTN   = { type: 'spring', stiffness: 420, damping: 26 };

// ─── GPS Location Icon ───────────────────────────────────────────────────────
function LocateIcon({ isLocating }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      style={{
        transition: 'transform 0.3s ease',
        transform: isLocating ? 'scale(1.1)' : 'scale(1)',
      }}
    >
      <circle
        cx="12"
        cy="12"
        r="3"
        fill={isLocating ? '#C9A96E' : 'rgba(201, 169, 110, 0.7)'}
      />
      <path
        d="M12 2v3M12 19v3M2 12h3M19 12h3"
        stroke={isLocating ? '#C9A96E' : 'rgba(201, 169, 110, 0.7)'}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle
        cx="12"
        cy="12"
        r="8"
        stroke={isLocating ? '#C9A96E' : 'rgba(201, 169, 110, 0.5)'}
        strokeWidth="1.5"
        fill="none"
      />
    </svg>
  );
}

// Props:
//   onRouteConfirmed  {(pickup: string, dropoff: string, pickupCoords?: [lng, lat], dropoffCoords?: [lng, lat]) => void}
//   onLocationUpdate  {(coords: [lng, lat]) => void}  — notifies parent (map) of GPS location
export default function CommandCenter({ onRouteConfirmed, onLocationUpdate, mapSelectedLocation }) {
  const [collapsed, setCollapsed] = useState(false);
  const [, setSearchParams] = useSearchParams();

  // GPS state
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [pickupCoords, setPickupCoords] = useState(null); // [longitude, latitude]
  const [dropoffCoords, setDropoffCoords] = useState(null); // [longitude, latitude]

  // Track which input field was last focused for map click routing
  const [activeInput, setActiveInput] = useState('pickup'); // 'pickup' | 'destination'

  // Live fare estimate data (populated when both coords available)
  const [liveEstimate, setLiveEstimate] = useState(null);
  const estimateTimerRef = useRef(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(rideBookingSchema),
    defaultValues: { pickup: '', dropoff: '' },
  });

  const pickupValue      = watch('pickup');
  const destinationValue = watch('dropoff');
  const isAuthenticated  = !!getUser();

  // ─── Map Click → Auto-fill Input ──────────────────────────────────────────
  useEffect(() => {
    if (!mapSelectedLocation) return;

    const { lngLat, address } = mapSelectedLocation;
    const slot = activeInput === 'pickup' ? 'pickup' : 'destination';

    rideActions.setBookingLocation(slot, {
      address,
      coordinates: lngLat,
    });

    if (activeInput === 'pickup') {
      setValue('pickup', address, { shouldValidate: true });
      setPickupCoords(lngLat);
      onLocationUpdate?.(lngLat);
    } else {
      setValue('dropoff', address, { shouldValidate: true });
      setDropoffCoords(lngLat);
    }
  }, [mapSelectedLocation, activeInput, setValue, onLocationUpdate]);

  // ─── Live fare estimation when both coords available ──────────────────────
  useEffect(() => {
    if (!pickupCoords || !dropoffCoords) {
      setLiveEstimate(null);
      return;
    }

    // Debounce API calls
    clearTimeout(estimateTimerRef.current);
    estimateTimerRef.current = setTimeout(async () => {
      try {
        const [pLng, pLat] = pickupCoords;
        const [dLng, dLat] = dropoffCoords;
        const res = await fetch(
          `/api/rides/estimate?pickup_lng=${pLng}&pickup_lat=${pLat}&dropoff_lng=${dLng}&dropoff_lat=${dLat}`,
          { headers: { Authorization: `Bearer ${localStorage.getItem('executive_token')}` } }
        );
        if (res.ok) {
          const data = await res.json();
          setLiveEstimate(data);
        }
      } catch { /* silent fail — metrics will show defaults */ }
    }, 600);

    return () => clearTimeout(estimateTimerRef.current);
  }, [pickupCoords, dropoffCoords]);

  // ─── Locate Me Handler ─────────────────────────────────────────────────────
  const handleLocateMe = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser');
      return;
    }

    setIsLocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const coords = [longitude, latitude]; // GeoJSON format: [lng, lat]

        setPickupCoords(coords);
        setActiveInput('pickup');
        rideActions.setBookingLocation('pickup', {
          address: '',
          coordinates: coords,
        });
        setIsLocating(false);

        // Try reverse geocoding to get address
        try {
          const response = await fetch(
            `https://api.mapbox.com/geocoding/v5/mapbox.places/${longitude},${latitude}.json?access_token=${import.meta.env.VITE_MAPBOX_ACCESS_TOKEN}`
          );
          const data = await response.json();

          if (data.features && data.features.length > 0) {
            const address = data.features[0].place_name;
            setValue('pickup', address);
            rideActions.setBookingLocation('pickup', {
              address,
              coordinates: coords,
            });
          } else {
            setValue('pickup', `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
            rideActions.setBookingLocation('pickup', {
              address: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
              coordinates: coords,
            });
          }
        } catch {
          // Fallback to coordinates if geocoding fails
          setValue('pickup', `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
          rideActions.setBookingLocation('pickup', {
            address: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
            coordinates: coords,
          });
        }

        // Notify parent component (map) of new location
        onLocationUpdate?.(coords);
      },
      (error) => {
        setIsLocating(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError('Location access denied. Please enable location services.');
            break;
          case error.POSITION_UNAVAILABLE:
            setLocationError('Location information unavailable.');
            break;
          case error.TIMEOUT:
            setLocationError('Location request timed out.');
            break;
          default:
            setLocationError('An unknown error occurred.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  }, [setValue, onLocationUpdate]);

  function onValid(data) {
    if (!isAuthenticated) {
      setSearchParams({ auth: 'true' });
      return;
    }
    // Pass both address strings and both coordinate sets
    onRouteConfirmed?.(data.pickup, data.dropoff, pickupCoords, dropoffCoords);
  }

  return (
    <div style={S.anchor}>
      <motion.form
        style={S.sheet}
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={SPRING_SHEET}
        layout
        role="region"
        aria-label="Ride booking panel"
        onSubmit={handleSubmit(onValid)}
        noValidate
      >

        {/* ── Drag handle ──────────────────────────────────────────────── */}
        <div
          style={S.handleWrap}
          onClick={() => setCollapsed(c => !c)}
          role="button"
          aria-label={collapsed ? 'Expand booking panel' : 'Collapse booking panel'}
          aria-expanded={!collapsed}
        >
          <div style={S.handle} />
          <motion.svg
            width="12" height="7" viewBox="0 0 12 7" fill="none"
            animate={{ rotate: collapsed ? 180 : 0 }}
            transition={{ duration: 0.24, ease: 'easeInOut' }}
            style={{ opacity: 0.4, display: 'block' }}
            aria-hidden="true"
          >
            <path d="M1 1L6 6L11 1" stroke="rgba(255,255,255,0.85)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </motion.svg>
        </div>

        <AnimatePresence initial={false}>
          {!collapsed && (
            <motion.div
              key="content"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 26 }}
              style={{ overflow: "hidden", display: "flex", flexDirection: "column", gap: 14 }}
            >

              {/* ── Pickup ───────────────────────────────────────────────────── */}
              <p style={S.sectionLabel}>Pickup</p>
              <div style={S.inputRow}>
                <span style={S.inputDot(pickupCoords ? '#4ADE80' : 'rgba(200, 191, 176, 0.9)')} aria-hidden="true" />
                <input
                  style={{
                    ...S.input,
                    ...(errors.pickup ? { caretColor: '#8B0000' } : {}),
                  }}
                  type="text"
                  placeholder="Current location"
                  aria-label="Pickup location"
                  autoComplete="off"
                  spellCheck={false}
                  onFocus={() => setActiveInput('pickup')}
                  {...register('pickup')}
                />
                {/* ── Locate Me Button ─────────────────────────────────────── */}
                <motion.button
                  type="button"
                  style={{
                    ...S.locateBtn,
                    ...(isLocating || pickupCoords ? S.locateBtnActive : {}),
                  }}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleLocateMe}
                  disabled={isLocating}
                  aria-label="Use current location"
                  title="Locate Me"
                >
                  {isLocating ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    >
                      <LocateIcon isLocating={true} />
                    </motion.div>
                  ) : (
                    <LocateIcon isLocating={!!pickupCoords} />
                  )}
                </motion.button>
              </div>

              {/* ── GPS Status Indicator ─────────────────────────────────────── */}
              <AnimatePresence>
                {pickupCoords && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    style={S.gpsIndicator}
                  >
                    <div style={S.gpsDot} />
                    <span style={S.gpsText}>
                      GPS: {pickupCoords[1].toFixed(4)}, {pickupCoords[0].toFixed(4)}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ── Location Error ───────────────────────────────────────────── */}
              {locationError && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={{
                    fontFamily: FONT_SANS,
                    fontSize: 11,
                    color: '#EF4444',
                    textAlign: 'center',
                    margin: '-6px 0 0 0',
                  }}
                >
                  {locationError}
                </motion.p>
              )}

              <FieldError message={errors.pickup?.message} />

              {/* ── Destination ──────────────────────────────────────────────── */}
              <p style={S.sectionLabel}>Destination</p>
              <div style={S.inputRow}>
                <span style={S.inputDot(dropoffCoords ? '#C9A96E' : 'rgba(120, 120, 120, 0.65)')} aria-hidden="true" />
                <input
                  style={{
                    ...S.input,
                    ...(errors.dropoff ? { caretColor: '#8B0000' } : {}),
                  }}
                  type="text"
                  placeholder="Where to? (type or tap map)"
                  aria-label="Drop-off destination"
                  autoComplete="off"
                  spellCheck={false}
                  onFocus={() => setActiveInput('destination')}
                  {...register('dropoff')}
                />
              </div>
              <FieldError message={errors.dropoff?.message} />

              <div style={S.divider} aria-hidden="true" />

              {/* ── Metrics row — 4 columns with vertical dividers ───────────── */}
              <div style={S.metaRow} aria-label="Journey estimates">
                <div style={S.metaItem}>
                  <span style={S.metaValue}>{liveEstimate ? `${liveEstimate.estimated_duration_mins} min` : '— min'}</span>
                  <span style={S.metaLabel}>ETA</span>
                </div>
                <div style={S.metaDivider} />
                <div style={S.metaItem}>
                  <span style={S.metaValue}>{liveEstimate ? `${liveEstimate.distance_km} km` : '— km'}</span>
                  <span style={S.metaLabel}>Distance</span>
                </div>
                <div style={S.metaDivider} />
                <div style={S.metaItem}>
                  <span style={S.metaValue}>{liveEstimate?.estimates?.[0] ? formatINR(liveEstimate.estimates[0].fare) : '—'}</span>
                  <span style={S.metaLabel}>Fare Est.</span>
                </div>
                <div style={S.metaDivider} />
                <div style={S.metaItem}>
                  <span style={S.metaValue}>Executive</span>
                  <span style={S.metaLabel}>Class</span>
                </div>
              </div>

              <div style={S.divider} aria-hidden="true" />

              {/* ── Auth hint ───────────────────────────────────────────────── */}
              {!isAuthenticated && pickupValue && destinationValue && (
                <motion.p
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontSize: 12,
                    color: '#C9A96E',
                    letterSpacing: '0.04em',
                    marginTop: 0,
                    textAlign: 'center',
                  }}
                >
                  Sign in to confirm your ride
                </motion.p>
              )}

              {/* ── Confirm CTA ─────────────────────────────────────────────── */}
              <motion.button
                style={S.confirmBtn}
                whileHover={{
                  scale: 1.02,
                  boxShadow: '0 4px 20px rgba(200, 191, 176, 0.22), inset 0 1px 0 rgba(255,255,255,0.28)',
                }}
                whileTap={{ scale: 0.97 }}
                transition={SPRING_BTN}
                aria-label="Confirm ride booking"
                type="submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.2em', opacity: 0.6 }} className="animate-pulse">
                    [ BOOKING... ]
                  </span>
                ) : (
                  'Confirm Ride'
                )}
              </motion.button>

            </motion.div>
          )}
        </AnimatePresence>

      </motion.form>

      {/* ── CSS Keyframes for GPS pulse animation ─────────────────────────── */}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.7; transform: scale(1.2); }
        }
      `}</style>
    </div>
  );
}
