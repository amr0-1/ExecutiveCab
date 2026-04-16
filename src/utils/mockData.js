// ═══════════════════════════════════════════════════════════════════════════════
//  mockData.js — Centralized fake-backend data for Executive Ride
//
//  All coordinates are [longitude, latitude] to match the Mapbox GL JS
//  convention used throughout the application.
//
//  Default city: Rajkot, Gujarat, India
//    Centre: 70.8022° E, 22.3039° N
// ═══════════════════════════════════════════════════════════════════════════════

// ─── Phase 1: Discovery ───────────────────────────────────────────────────────

/** Default map centre [lng, lat] — Rajkot, Gujarat */
export const DEFAULT_LOCATION = [70.8022, 22.3039];

/** Nearby idle drivers scattered around the default centre for sonar-pulse markers */
export const NEARBY_DRIVERS = [
  { id: 'drv-01', location: [70.8058, 22.3061] },
  { id: 'drv-02', location: [70.7988, 22.3015] },
  { id: 'drv-03', location: [70.8075, 22.2998] },
  { id: 'drv-04', location: [70.7952, 22.3072] },
];

// ─── Phase 2: Vehicle Tiers ───────────────────────────────────────────────────

/**
 * Vehicle tier options displayed in RideCarousel.
 * `price` is a pre-formatted INR string; `basePrice` is the raw number used
 * by the odometer animation.
 */
export const VEHICLE_TIERS = [
  {
    id:        'economy',
    tier:      'Economy',
    label:     'ECONOMY',
    sublabel:  'Hatchback · Up to 3',
    icon:      '🚗',
    name:      'Economy Hatchback',
    capacity:  3,
    eta:       '3 mins',
    price:     '₹180',
    basePrice: 180,
    distanceKm: 2.4,
  },
  {
    id:        'executive',
    tier:      'Executive',
    label:     'EXECUTIVE',
    sublabel:  'Sedan · Up to 4',
    icon:      '🚙',
    name:      'Executive Sedan',
    capacity:  4,
    eta:       '5 mins',
    price:     '₹280',
    basePrice: 280,
    distanceKm: 2.4,
  },
  {
    id:        'luxury-suv',
    tier:      'Luxury SUV',
    label:     'LUXURY SUV',
    sublabel:  'Full-size SUV · Up to 6',
    icon:      '🚐',
    name:      'Luxury SUV',
    capacity:  6,
    eta:       '8 mins',
    price:     '₹450',
    basePrice: 450,
    distanceKm: 2.4,
  },
];

// ─── Phase 2: Matched Driver ──────────────────────────────────────────────────

/**
 * The single driver object revealed by MatchingOverlay after the search
 * animation completes.  The component can still randomly pick from
 * NEARBY_DRIVERS; this export is the featured "premium" match shown when
 * the user confirms a ride.
 */
export const MATCHED_DRIVER = {
  id:             'drv-vk-01',
  name:           'Vikram',
  surname:        'Rathod',
  rating:         4.9,
  trips:          2156,
  vehicleModel:   'Skoda Superb',
  vehicle:        'Skoda Superb',       // alias used by DriverCard
  licensePlate:   'GJ-03-AB-1234',
  plate:          'GJ-03-AB-1234',      // alias used by DriverCard
  avatarInitials: 'VR',
  avatarUrl:      'https://i.pravatar.cc/150?u=vikram-rathod',
  eta:            5,
};

// ─── Phase 3: Route & GPS Stream ─────────────────────────────────────────────

/**
 * TRIP_ROUTE — an array of [lng, lat] waypoints representing the Glowing
 * Thread route rendered as a Mapbox LineString.
 *
 * The path starts near DEFAULT_LOCATION and winds through Rajkot's main
 * corridors, ending near the railway station approx. 4 km away.
 *
 * 18 waypoints → smooth-looking line at zoom 14–16.
 */
export const TRIP_ROUTE = [
  [70.8022, 22.3039],   // 0  — pickup (Aji Dam Road area)
  [70.8034, 22.3045],   // 1
  [70.8048, 22.3052],   // 2
  [70.8065, 22.3060],   // 3  — turns onto Kalawad Road
  [70.8080, 22.3058],   // 4
  [70.8095, 22.3050],   // 5
  [70.8110, 22.3040],   // 6  — University Road junction
  [70.8120, 22.3025],   // 7
  [70.8118, 22.3008],   // 8  — turns south
  [70.8105, 22.2995],   // 9
  [70.8090, 22.2985],   // 10 — Yagnik Road
  [70.8072, 22.2978],   // 11
  [70.8055, 22.2972],   // 12
  [70.8038, 22.2968],   // 13 — Dhebarbhai Road
  [70.8020, 22.2960],   // 14
  [70.8005, 22.2950],   // 15
  [70.7990, 22.2942],   // 16 — Rajkot Railway Station approach
  [70.7978, 22.2935],   // 17 — destination (Railway Station)
];

/**
 * LIVE_GPS_STREAM — a function that returns the coordinate at a fractional
 * position `t` (0 → start, 1 → end) along the TRIP_ROUTE polyline.
 *
 * Usage:  const pos = LIVE_GPS_STREAM(0.35);  // 35 % of way through route
 *
 * The ExecutiveMap animation loop already handles interpolation internally;
 * this helper is exported for any component that needs a snapshot position
 * (e.g. a progress bar or a heads-up overlay).
 */
export function LIVE_GPS_STREAM(t) {
  const totalSegments = TRIP_ROUTE.length - 1;
  const scaledT       = Math.max(0, Math.min(1, t)) * totalSegments;
  const segIndex      = Math.min(Math.floor(scaledT), totalSegments - 1);
  const segT          = scaledT - segIndex;

  const [lng1, lat1] = TRIP_ROUTE[segIndex];
  const [lng2, lat2] = TRIP_ROUTE[segIndex + 1];

  return [
    lng1 + (lng2 - lng1) * segT,
    lat1 + (lat2 - lat1) * segT,
  ];
}
