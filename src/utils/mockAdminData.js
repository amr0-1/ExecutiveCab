// ═══════════════════════════════════════════════════════════════════════════════
//  mockAdminData.js — Admin-Portal mock data for Executive Ride
//
//  Sections:
//    1. Base location & global dashboard metrics
//    2. Fleet Roster   — 52 drivers across Rajkot
//    3. Active Trips   — 4 trips with full GeoJSON route polylines
//    4. Demand Heatmap — GeoJSON FeatureCollection (3 surge clusters, 104 pts)
//
//  All coordinates: [longitude, latitude] — Mapbox GL JS convention.
//  Default city: Rajkot, Gujarat, India (70.8022° E, 22.3039° N)
// ═══════════════════════════════════════════════════════════════════════════════


// ─── 1. Base Location & Global Dashboard Metrics ─────────────────────────────

/** Admin map centre [lng, lat] */
export const ADMIN_CENTER_LOCATION = [70.8022, 22.3039];

/**
 * Slot-machine counter starting values for the top KPI bar.
 *   totalRevenue          — cumulative INR earned today
 *   activeRides           — rides currently in progress platform-wide
 *   availableDrivers      — drivers in 'idle' state right now
 *   currentSurgeMultiplier — live demand multiplier (1.0 = base fare)
 */
export const GLOBAL_METRICS = {
  totalRevenue:           145250,
  activeRides:            8,
  availableDrivers:       42,
  currentSurgeMultiplier: 1.2,
};


// ─── 2. Fleet Roster (52 drivers) ────────────────────────────────────────────
//  status: 'idle' | 'on-trip' | 'offline'
//  Coordinates are distributed within a ~10 km radius of ADMIN_CENTER_LOCATION.
//  Status counts: 31 idle · 12 on-trip · 9 offline

export const FLEET_ROSTER = [
  // ── Core city & Airport belt ─────────────────────────────────────────────
  { id: 'fl-001', name: 'Arjun Sharma',          vehicleModel: 'Skoda Superb',         licensePlate: 'GJ-03-AB-1234', status: 'on-trip',  location: [70.7796, 22.3091] },
  { id: 'fl-002', name: 'Kavitha Nair',           vehicleModel: 'Toyota Innova Crysta', licensePlate: 'GJ-03-CD-5678', status: 'idle',     location: [70.8148, 22.3105] },
  { id: 'fl-003', name: 'Rohan Desai',            vehicleModel: 'Honda City',           licensePlate: 'GJ-03-EF-9012', status: 'idle',     location: [70.7935, 22.3198] },
  { id: 'fl-004', name: 'Priyanka Patel',         vehicleModel: 'Maruti Suzuki Ciaz',   licensePlate: 'GJ-03-GH-3456', status: 'offline',  location: [70.8255, 22.3210] },
  { id: 'fl-005', name: 'Vivek Mehta',            vehicleModel: 'Hyundai Verna',        licensePlate: 'GJ-03-IJ-7890', status: 'on-trip',  location: [70.7868, 22.2878] },
  { id: 'fl-006', name: 'Sunita Krishnan',        vehicleModel: 'Skoda Octavia',        licensePlate: 'GJ-03-KL-2345', status: 'idle',     location: [70.7650, 22.3145] },
  { id: 'fl-007', name: 'Aditya Kumar',           vehicleModel: 'Volkswagen Passat',    licensePlate: 'GJ-03-MN-6789', status: 'idle',     location: [70.8380, 22.3165] },

  // ── Raiya / University Road corridor ─────────────────────────────────────
  { id: 'fl-008', name: 'Meera Iyer',             vehicleModel: 'Toyota Camry',         licensePlate: 'GJ-03-OP-1234', status: 'on-trip',  location: [70.8445, 22.2975] },
  { id: 'fl-009', name: 'Suresh Chandra',         vehicleModel: 'Kia Carnival',         licensePlate: 'GJ-01-QR-5678', status: 'idle',     location: [70.7912, 22.3010] },
  { id: 'fl-010', name: 'Ananya Gupta',           vehicleModel: 'Mercedes-Benz E-Class',licensePlate: 'GJ-03-ST-9012', status: 'on-trip',  location: [70.8320, 22.2890] },
  { id: 'fl-011', name: 'Rajesh Pillai',          vehicleModel: 'BMW 5 Series',         licensePlate: 'GJ-03-UV-3456', status: 'idle',     location: [70.7882, 22.3068] },
  { id: 'fl-012', name: 'Divya Malhotra',         vehicleModel: 'Audi A6',              licensePlate: 'GJ-03-WX-7890', status: 'offline',  location: [70.8110, 22.3022] },
  { id: 'fl-013', name: 'Nikhil Rao',             vehicleModel: 'Volvo XC60',           licensePlate: 'GJ-05-YZ-1234', status: 'idle',     location: [70.7740, 22.3012] },
  { id: 'fl-014', name: 'Smita Bhatt',            vehicleModel: 'Toyota Fortuner',      licensePlate: 'GJ-03-AA-5678', status: 'idle',     location: [70.8022, 22.3180] },

  // ── Gondal Road & South Rajkot ────────────────────────────────────────────
  { id: 'fl-015', name: 'Harshad Modi',           vehicleModel: 'Mahindra XUV700',      licensePlate: 'GJ-03-BB-9012', status: 'on-trip',  location: [70.7750, 22.2980] },
  { id: 'fl-016', name: 'Sanjay Dubey',           vehicleModel: 'Tata Nexon EV',        licensePlate: 'GJ-03-CC-3456', status: 'idle',     location: [70.8200, 22.2940] },
  { id: 'fl-017', name: 'Tanvi Dixit',            vehicleModel: 'Kia Seltos',           licensePlate: 'GJ-03-DD-7890', status: 'offline',  location: [70.7980, 22.3250] },
  { id: 'fl-018', name: 'Karan Oberoi',           vehicleModel: 'Hyundai Creta',        licensePlate: 'GJ-03-EE-1234', status: 'idle',     location: [70.8450, 22.3100] },
  { id: 'fl-019', name: 'Nandini Ghosh',          vehicleModel: 'Volkswagen Tiguan',    licensePlate: 'GJ-04-FF-5678', status: 'idle',     location: [70.7680, 22.2900] },
  { id: 'fl-020', name: 'Varun Bajaj',            vehicleModel: 'Honda Accord',         licensePlate: 'GJ-03-GG-9012', status: 'on-trip',  location: [70.8060, 22.2850] },

  // ── Bhakti Nagar & North-West belt ───────────────────────────────────────
  { id: 'fl-021', name: 'Chandni Jain',           vehicleModel: 'Maruti Suzuki Ertiga', licensePlate: 'GJ-03-HH-3456', status: 'idle',     location: [70.7850, 22.3150] },
  { id: 'fl-022', name: 'Manish Kulkarni',        vehicleModel: 'Tata Safari',          licensePlate: 'GJ-03-II-7890', status: 'offline',  location: [70.8280, 22.3080] },
  { id: 'fl-023', name: 'Anita Trivedi',          vehicleModel: 'Honda City',           licensePlate: 'GJ-03-JJ-1234', status: 'idle',     location: [70.7920, 22.2870] },
  { id: 'fl-024', name: 'Piyush Rastogi',         vehicleModel: 'Hyundai Verna',        licensePlate: 'GJ-03-KK-5678', status: 'idle',     location: [70.8155, 22.3220] },
  { id: 'fl-025', name: 'Shruti Banerjee',        vehicleModel: 'Skoda Octavia',        licensePlate: 'GJ-03-LL-9012', status: 'on-trip',  location: [70.7710, 22.3200] },
  { id: 'fl-026', name: 'Devendra Patil',         vehicleModel: 'Maruti Suzuki Ciaz',   licensePlate: 'GJ-03-MM-3456', status: 'idle',     location: [70.8348, 22.2930] },
  { id: 'fl-027', name: 'Aishwarya Nambiar',      vehicleModel: 'Skoda Superb',         licensePlate: 'GJ-03-NN-7890', status: 'idle',     location: [70.7830, 22.2960] },

  // ── Kalavad Road & North-East sector ─────────────────────────────────────
  { id: 'fl-028', name: 'Ritesh Sinha',           vehicleModel: 'Toyota Innova Crysta', licensePlate: 'GJ-03-OO-1234', status: 'offline',  location: [70.8090, 22.3300] },
  { id: 'fl-029', name: 'Pallavi Mukherjee',      vehicleModel: 'BMW 5 Series',         licensePlate: 'GJ-01-PP-5678', status: 'idle',     location: [70.7600, 22.3060] },
  { id: 'fl-030', name: 'Sachin Tyagi',           vehicleModel: 'Kia Carnival',         licensePlate: 'GJ-03-QQ-9012', status: 'idle',     location: [70.8520, 22.3030] },
  { id: 'fl-031', name: 'Komal Menon',            vehicleModel: 'Audi A6',              licensePlate: 'GJ-03-RR-3456', status: 'on-trip',  location: [70.7998, 22.2780] },
  { id: 'fl-032', name: 'Ajay Thakur',            vehicleModel: 'Mahindra XUV700',      licensePlate: 'GJ-03-SS-7890', status: 'idle',     location: [70.8210, 22.3158] },
  { id: 'fl-033', name: 'Shakuntala Rao',         vehicleModel: 'Volvo XC60',           licensePlate: 'GJ-03-TT-1234', status: 'offline',  location: [70.7755, 22.2848] },
  { id: 'fl-034', name: 'Brijesh Chauhan',        vehicleModel: 'Toyota Camry',         licensePlate: 'GJ-03-UU-5678', status: 'idle',     location: [70.8412, 22.3248] },

  // ── Mavdi & Far-West zone ─────────────────────────────────────────────────
  { id: 'fl-035', name: 'Aarti Sengupta',         vehicleModel: 'Volkswagen Passat',    licensePlate: 'GJ-05-VV-9012', status: 'idle',     location: [70.7688, 22.3285] },
  { id: 'fl-036', name: 'Mihir Bhattacharya',     vehicleModel: 'Honda Accord',         licensePlate: 'GJ-03-WW-3456', status: 'on-trip',  location: [70.8068, 22.2920] },
  { id: 'fl-037', name: 'Leela Varma',            vehicleModel: 'Tata Nexon EV',        licensePlate: 'GJ-03-XX-7890', status: 'idle',     location: [70.7892, 22.3238] },
  { id: 'fl-038', name: 'Tushar Deshpande',       vehicleModel: 'Kia Seltos',           licensePlate: 'GJ-03-YY-1234', status: 'idle',     location: [70.8352, 22.3018] },
  { id: 'fl-039', name: 'Ritu Kapoor',            vehicleModel: 'Hyundai Creta',        licensePlate: 'GJ-03-ZZ-5678', status: 'offline',  location: [70.7648, 22.2968] },
  { id: 'fl-040', name: 'Naveen Joshi',           vehicleModel: 'Maruti Suzuki Ertiga', licensePlate: 'GJ-03-BA-9012', status: 'idle',     location: [70.8138, 22.2888] },

  // ── Kothariya & Pedak Road extremity ─────────────────────────────────────
  { id: 'fl-041', name: 'Deepika Tiwari',         vehicleModel: 'Tata Safari',          licensePlate: 'GJ-03-CA-3456', status: 'idle',     location: [70.7968, 22.3310] },
  { id: 'fl-042', name: 'Gaurav Saxena',          vehicleModel: 'Skoda Superb',         licensePlate: 'GJ-04-DA-7890', status: 'on-trip',  location: [70.8478, 22.3178] },
  { id: 'fl-043', name: 'Indira Chattopadhyay',   vehicleModel: 'Mercedes-Benz E-Class',licensePlate: 'GJ-03-EA-1234', status: 'idle',     location: [70.7725, 22.3112] },
  { id: 'fl-044', name: 'Mahesh Pandey',          vehicleModel: 'Toyota Fortuner',      licensePlate: 'GJ-03-FA-5678', status: 'offline',  location: [70.8310, 22.2968] },
  { id: 'fl-045', name: 'Lavanya Krishnamurthy',  vehicleModel: 'Honda City',           licensePlate: 'GJ-03-GA-9012', status: 'idle',     location: [70.7842, 22.3025] },

  // ── 150 Foot Ring Road & Trikon Baug ─────────────────────────────────────
  { id: 'fl-046', name: 'Vikas Srivastava',       vehicleModel: 'Hyundai Verna',        licensePlate: 'GJ-03-HA-3456', status: 'idle',     location: [70.8245, 22.3268] },
  { id: 'fl-047', name: 'Swati Mishra',           vehicleModel: 'Volkswagen Tiguan',    licensePlate: 'GJ-03-IA-7890', status: 'on-trip',  location: [70.7955, 22.2808] },
  { id: 'fl-048', name: 'Pramod Khanna',          vehicleModel: 'Kia Carnival',         licensePlate: 'GJ-03-JA-1234', status: 'idle',     location: [70.8158, 22.3042] },
  { id: 'fl-049', name: 'Rashmi Avasthi',         vehicleModel: 'Maruti Suzuki Ciaz',   licensePlate: 'GJ-03-KA-5678', status: 'offline',  location: [70.7590, 22.3210] },
  { id: 'fl-050', name: 'Kuldeep Garg',           vehicleModel: 'Skoda Octavia',        licensePlate: 'GJ-03-LA-9012', status: 'idle',     location: [70.8422, 22.2862] },
  { id: 'fl-051', name: 'Pooja Tripathi',         vehicleModel: 'Tata Nexon EV',        licensePlate: 'GJ-03-MA-3456', status: 'idle',     location: [70.7812, 22.3178] },
  { id: 'fl-052', name: 'Siddharth Naik',         vehicleModel: 'BMW 5 Series',         licensePlate: 'GJ-03-NA-7890', status: 'on-trip',  location: [70.8068, 22.3138] },
];


// ─── 3. Active Trips (The Glowing Threads) ───────────────────────────────────
//
//  Each trip carries a full GeoJSON LineString for the Mapbox route layer plus
//  a `currentPositionIndex` that the animation loop advances frame-by-frame.
//  driverId values correspond to 'on-trip' fleet roster entries above.

export const ACTIVE_TRIPS = [

  // ── Trip A: Airport → Rajkot Railway Station ──────────────────────────────
  {
    tripId:               'trip-alpha-001',
    driverId:             'fl-001',       // Arjun Sharma · Skoda Superb
    passengerName:        'Riya Malhotra',
    currentFare:          112,            // INR accrued so far
    eta:                  9,              // minutes remaining
    currentPositionIndex: 3,             // vehicle is at waypoint [3]
    route: [
      [70.7796, 22.3091],   //  0 — Rajkot Airport gate
      [70.7812, 22.3082],   //  1 — Aerodrome circle
      [70.7828, 22.3072],   //  2
      [70.7842, 22.3065],   //  3 — ← vehicle current position
      [70.7856, 22.3055],   //  4 — Past Trikon Baug approach
      [70.7870, 22.3048],   //  5
      [70.7882, 22.3038],   //  6 — Near New Bus Stand
      [70.7892, 22.3025],   //  7
      [70.7900, 22.3012],   //  8
      [70.7908, 22.2998],   //  9 — Dhebarbhai Road junction
      [70.7915, 22.2984],   // 10
      [70.7922, 22.2970],   // 11
      [70.7932, 22.2960],   // 12 — Nirmala Convent area
      [70.7948, 22.2950],   // 13
      [70.7963, 22.2942],   // 14
      [70.7978, 22.2935],   // 15 — Rajkot Railway Station
    ],
  },

  // ── Trip B: Gondal Road → Yagnik Road ─────────────────────────────────────
  {
    tripId:               'trip-beta-002',
    driverId:             'fl-005',       // Vivek Mehta · Hyundai Verna
    passengerName:        'Nisha Verma',
    currentFare:          185,
    eta:                  12,
    currentPositionIndex: 5,             // vehicle is at waypoint [5]
    route: [
      [70.7868, 22.2878],   //  0 — Gondal Road south terminus
      [70.7882, 22.2888],   //  1
      [70.7896, 22.2902],   //  2
      [70.7905, 22.2918],   //  3
      [70.7912, 22.2935],   //  4
      [70.7920, 22.2952],   //  5 — ← vehicle current position
      [70.7928, 22.2968],   //  6
      [70.7938, 22.2982],   //  7 — Railway Station underpass
      [70.7950, 22.2995],   //  8
      [70.7965, 22.3005],   //  9
      [70.7982, 22.3012],   // 10 — Kanak Road
      [70.8000, 22.3018],   // 11
      [70.8018, 22.3022],   // 12
      [70.8038, 22.3025],   // 13
      [70.8058, 22.3028],   // 14
      [70.8080, 22.3032],   // 15
      [70.8100, 22.3038],   // 16 — Yagnik Road destination
    ],
  },

  // ── Trip C: Pedak Road → Kalavad Road ────────────────────────────────────
  {
    tripId:               'trip-gamma-003',
    driverId:             'fl-010',       // Ananya Gupta · Mercedes-Benz E-Class
    passengerName:        'Sameer Ahuja',
    currentFare:          68,
    eta:                  14,
    currentPositionIndex: 2,             // vehicle is at waypoint [2]
    route: [
      [70.8320, 22.2890],   //  0 — Pedak Road industrial zone
      [70.8318, 22.2912],   //  1
      [70.8315, 22.2935],   //  2 — ← vehicle current position
      [70.8310, 22.2958],   //  3
      [70.8305, 22.2982],   //  4
      [70.8300, 22.3005],   //  5 — Raiya Road crossing
      [70.8295, 22.3028],   //  6
      [70.8288, 22.3052],   //  7
      [70.8282, 22.3075],   //  8 — University Road approach
      [70.8275, 22.3098],   //  9
      [70.8270, 22.3118],   // 10
      [70.8265, 22.3138],   // 11
      [70.8262, 22.3158],   // 12
      [70.8260, 22.3178],   // 13
      [70.8258, 22.3198],   // 14
      [70.8255, 22.3210],   // 15 — Kalavad Road destination
    ],
  },

  // ── Trip D: West Rajkot (Mavdi) → 150 Foot Ring Road ─────────────────────
  {
    tripId:               'trip-delta-004',
    driverId:             'fl-025',       // Shruti Banerjee · Skoda Octavia
    passengerName:        'Priti Sood',
    currentFare:          234,
    eta:                  7,
    currentPositionIndex: 7,             // vehicle is at waypoint [7]
    route: [
      [70.7710, 22.3200],   //  0 — Mavdi area
      [70.7730, 22.3192],   //  1
      [70.7752, 22.3185],   //  2
      [70.7775, 22.3178],   //  3
      [70.7798, 22.3168],   //  4
      [70.7820, 22.3158],   //  5
      [70.7842, 22.3148],   //  6
      [70.7862, 22.3138],   //  7 — ← vehicle current position (Bhakti Nagar fringe)
      [70.7880, 22.3128],   //  8
      [70.7898, 22.3118],   //  9
      [70.7918, 22.3108],   // 10 — Sadguru Para Road
      [70.7938, 22.3098],   // 11
      [70.7958, 22.3088],   // 12
      [70.7978, 22.3078],   // 13
      [70.7998, 22.3068],   // 14
      [70.8018, 22.3060],   // 15
      [70.8048, 22.3055],   // 16
      [70.8080, 22.3052],   // 17
      [70.8100, 22.3050],   // 18 — 150 Foot Ring Road destination
    ],
  },
];


// ─── 4. Demand Heatmap  ───────────────────────────────────────────────────────
//
//  GeoJSON FeatureCollection powering the Mapbox heatmap layer.
//  Three surge clusters (104 total points):
//
//    Cluster A — Rajkot Civil Airport          [70.7796, 22.3091]  32 pts
//    Cluster B — City Centre / Saurashtra Pk   [70.7923, 22.2975]  40 pts
//    Cluster C — Kalavad Rd Shopping Corridor  [70.8180, 22.3150]  32 pts
//
//  Each feature carries a `weight` property (0.1 → 1.0).
//  The Mapbox heatmap layer maps weight → 'heatmap-weight' expression so
//  low-density periphery renders dark crimson and high-density core renders
//  bright gold.

export const DEMAND_HEATMAP = {
  type: 'FeatureCollection',
  features: [

    // ── CLUSTER A: Rajkot Civil Airport ─────────────────────────────────────
    // Core (weight 0.78 – 1.0)
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7796, 22.3091] }, properties: { weight: 1.00, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7800, 22.3093] }, properties: { weight: 0.95, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7792, 22.3089] }, properties: { weight: 0.91, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7804, 22.3087] }, properties: { weight: 0.88, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7789, 22.3095] }, properties: { weight: 0.85, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7802, 22.3096] }, properties: { weight: 0.82, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7793, 22.3085] }, properties: { weight: 0.80, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7807, 22.3094] }, properties: { weight: 0.78, cluster: 'airport' } },
    // Mid-ring (weight 0.42 – 0.70)
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7810, 22.3098] }, properties: { weight: 0.70, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7785, 22.3098] }, properties: { weight: 0.68, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7815, 22.3085] }, properties: { weight: 0.65, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7778, 22.3085] }, properties: { weight: 0.62, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7812, 22.3080] }, properties: { weight: 0.60, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7780, 22.3080] }, properties: { weight: 0.57, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7815, 22.3102] }, properties: { weight: 0.55, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7775, 22.3100] }, properties: { weight: 0.52, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7808, 22.3075] }, properties: { weight: 0.49, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7786, 22.3075] }, properties: { weight: 0.46, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7820, 22.3092] }, properties: { weight: 0.44, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7770, 22.3090] }, properties: { weight: 0.42, cluster: 'airport' } },
    // Outer fringe (weight 0.10 – 0.35)
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7825, 22.3105] }, properties: { weight: 0.35, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7765, 22.3107] }, properties: { weight: 0.32, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7830, 22.3090] }, properties: { weight: 0.30, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7760, 22.3090] }, properties: { weight: 0.27, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7818, 22.3068] }, properties: { weight: 0.25, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7775, 22.3068] }, properties: { weight: 0.23, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7822, 22.3112] }, properties: { weight: 0.21, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7768, 22.3112] }, properties: { weight: 0.19, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7802, 22.3065] }, properties: { weight: 0.17, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7792, 22.3065] }, properties: { weight: 0.15, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7835, 22.3082] }, properties: { weight: 0.13, cluster: 'airport' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7758, 22.3082] }, properties: { weight: 0.10, cluster: 'airport' } },

    // ── CLUSTER B: City Centre / Saurashtra Park (highest density) ───────────
    // Core (weight 0.76 – 1.0)
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7923, 22.2975] }, properties: { weight: 1.00, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7928, 22.2978] }, properties: { weight: 0.97, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7918, 22.2972] }, properties: { weight: 0.94, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7930, 22.2972] }, properties: { weight: 0.91, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7917, 22.2978] }, properties: { weight: 0.88, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7925, 22.2968] }, properties: { weight: 0.85, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7920, 22.2982] }, properties: { weight: 0.82, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7932, 22.2965] }, properties: { weight: 0.80, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7915, 22.2965] }, properties: { weight: 0.78, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7928, 22.2985] }, properties: { weight: 0.76, cluster: 'city-centre' } },
    // Mid-ring (weight 0.38 – 0.72)
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7938, 22.2985] }, properties: { weight: 0.72, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7908, 22.2985] }, properties: { weight: 0.68, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7942, 22.2972] }, properties: { weight: 0.65, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7905, 22.2972] }, properties: { weight: 0.62, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7935, 22.2958] }, properties: { weight: 0.60, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7912, 22.2958] }, properties: { weight: 0.56, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7940, 22.2990] }, properties: { weight: 0.53, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7905, 22.2990] }, properties: { weight: 0.50, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7923, 22.2950] }, properties: { weight: 0.48, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7945, 22.2996] }, properties: { weight: 0.45, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7900, 22.2996] }, properties: { weight: 0.43, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7950, 22.2965] }, properties: { weight: 0.41, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7895, 22.2965] }, properties: { weight: 0.39, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7923, 22.2998] }, properties: { weight: 0.41, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7920, 22.2948] }, properties: { weight: 0.38, cluster: 'city-centre' } },
    // Outer fringe (weight 0.10 – 0.34)
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7958, 22.2982] }, properties: { weight: 0.34, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7888, 22.2982] }, properties: { weight: 0.31, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7955, 22.2960] }, properties: { weight: 0.28, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7890, 22.2960] }, properties: { weight: 0.26, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7960, 22.3000] }, properties: { weight: 0.24, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7888, 22.3001] }, properties: { weight: 0.22, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7948, 22.2940] }, properties: { weight: 0.20, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7898, 22.2940] }, properties: { weight: 0.18, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7923, 22.2940] }, properties: { weight: 0.16, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7923, 22.3006] }, properties: { weight: 0.18, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7965, 22.2972] }, properties: { weight: 0.14, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7882, 22.2972] }, properties: { weight: 0.12, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7958, 22.2948] }, properties: { weight: 0.11, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7890, 22.3006] }, properties: { weight: 0.12, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7955, 22.3006] }, properties: { weight: 0.10, cluster: 'city-centre' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.7880, 22.2948] }, properties: { weight: 0.10, cluster: 'city-centre' } },

    // ── CLUSTER C: Kalavad Road Shopping Corridor ─────────────────────────────
    // Core (weight 0.72 – 1.0)
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8180, 22.3150] }, properties: { weight: 1.00, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8185, 22.3154] }, properties: { weight: 0.95, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8175, 22.3146] }, properties: { weight: 0.89, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8188, 22.3146] }, properties: { weight: 0.86, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8172, 22.3154] }, properties: { weight: 0.82, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8182, 22.3158] }, properties: { weight: 0.78, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8178, 22.3142] }, properties: { weight: 0.75, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8190, 22.3152] }, properties: { weight: 0.72, cluster: 'kalavad-mall' } },
    // Mid-ring (weight 0.38 – 0.68)
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8195, 22.3160] }, properties: { weight: 0.68, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8165, 22.3160] }, properties: { weight: 0.64, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8198, 22.3148] }, properties: { weight: 0.60, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8162, 22.3148] }, properties: { weight: 0.56, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8192, 22.3138] }, properties: { weight: 0.53, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8168, 22.3138] }, properties: { weight: 0.49, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8200, 22.3154] }, properties: { weight: 0.46, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8160, 22.3154] }, properties: { weight: 0.43, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8180, 22.3132] }, properties: { weight: 0.41, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8180, 22.3168] }, properties: { weight: 0.42, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8205, 22.3142] }, properties: { weight: 0.39, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8155, 22.3142] }, properties: { weight: 0.38, cluster: 'kalavad-mall' } },
    // Outer fringe (weight 0.10 – 0.32)
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8210, 22.3162] }, properties: { weight: 0.32, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8150, 22.3162] }, properties: { weight: 0.29, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8215, 22.3148] }, properties: { weight: 0.26, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8145, 22.3148] }, properties: { weight: 0.23, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8205, 22.3132] }, properties: { weight: 0.21, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8155, 22.3132] }, properties: { weight: 0.19, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8210, 22.3168] }, properties: { weight: 0.17, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8150, 22.3168] }, properties: { weight: 0.15, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8180, 22.3125] }, properties: { weight: 0.13, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8180, 22.3175] }, properties: { weight: 0.13, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8220, 22.3154] }, properties: { weight: 0.11, cluster: 'kalavad-mall' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [70.8140, 22.3154] }, properties: { weight: 0.10, cluster: 'kalavad-mall' } },
  ],
};


// ─── 5. ADMIN_LIVE_GPS_STREAM ─────────────────────────────────────────────────
//
//  Simulated real-time GPS configuration per active trip.
//  The animation loop in GlobalFleetMap.jsx consumes `advancePerTick` to
//  determine how far (as a fraction of one route-segment length) each sedan
//  advances every 800 ms of wall-clock time.
//
//    0.55  ≈ 1.45 s per segment  — Arjun, airport sprint
//    0.45  ≈ 1.78 s per segment  — Vivek, Gondal Road cruise
//    0.38  ≈ 2.10 s per segment  — Ananya, Pedak Road steady
//    0.62  ≈ 1.29 s per segment  — Shruti, Ring Road dash
//
//  Keys match the `tripId` values in ACTIVE_TRIPS.

export const ADMIN_LIVE_GPS_STREAM = {
  'trip-alpha-001': { advancePerTick: 0.55 },
  'trip-beta-002':  { advancePerTick: 0.45 },
  'trip-gamma-003': { advancePerTick: 0.38 },
  'trip-delta-004': { advancePerTick: 0.62 },
};


// ─── 5. Fleet Assets Ledger (derived from FLEET_ROSTER + enrichment) ─────────
//
//  Each asset adds:
//    assetStatus   'active' | 'expiring' | 'expired'
//    acceptanceRate  0–100
//    revenue         monthly INR
//    totalTrips      lifetime count
//    ratingTrend     30-day array of daily average ratings (3.0–5.0)

function generateRatingTrend(base) {
  return Array.from({ length: 30 }, (_, i) => {
    const drift = (Math.sin(i * 0.35) * 0.25) + (Math.random() - 0.5) * 0.18;
    return Math.round(Math.min(5.0, Math.max(3.2, base + drift)) * 100) / 100;
  });
}

const ASSET_STATUSES = ['active', 'active', 'active', 'active', 'expiring', 'expired'];

export const FLEET_ASSETS = FLEET_ROSTER.map((driver, idx) => ({
  id:              driver.id,
  driverName:      driver.name,
  vehicleModel:    driver.vehicleModel,
  licensePlate:    driver.licensePlate,
  fleetStatus:     driver.status,
  assetStatus:     ASSET_STATUSES[idx % ASSET_STATUSES.length],
  acceptanceRate:  Math.round(72 + Math.random() * 26),
  revenue:         Math.round(18000 + Math.random() * 62000),
  totalTrips:      Math.round(120 + Math.random() * 1400),
  ratingTrend:     generateRatingTrend(4.0 + (Math.random() - 0.3) * 0.6),
}));
