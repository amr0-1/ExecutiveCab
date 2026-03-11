// ═══════════════════════════════════════════════════════════════════════════════
//  driverMock.js — Mock data for the Driver-side experience
//
//  Exports: driverProfile, todayStats, earningsHistory, rideHistory,
//           currentRideRequest
// ═══════════════════════════════════════════════════════════════════════════════

export const driverProfile = {
  id:          'drv-exec-001',
  name:        'Rajesh Mehta',
  email:       'rajesh.mehta@executive.dev',
  phone:       '+91 98765 43210',
  avatarUrl:   null,
  rating:      4.92,
  totalTrips:  1847,
  memberSince: '2024-03-12',
  status:      'online',          // 'online' | 'offline' | 'on_trip'
  vehicle: {
    model:     'Mercedes E-Class',
    type:      'Sedan',
    plate:     'GJ 03 AB 7788',
    color:     'Obsidian Black',
    year:      2023,
  },
  verification: {
    license:      'verified',
    registration: 'verified',
    insurance:    'verified',
    background:   'verified',
  },
};

export const todayStats = {
  tripsCompleted: 6,
  hoursOnline:    4.5,
  earnings:       2340,     // INR
  acceptance:     94,       // percentage
  cancellation:   2,        // percentage
  rating:         4.95,
  peakMultiplier: 1.4,
};

export const earningsHistory = [
  { date: '2026-03-09', trips: 9,  earnings: 3680, hours: 7.2 },
  { date: '2026-03-08', trips: 7,  earnings: 2910, hours: 5.8 },
  { date: '2026-03-07', trips: 11, earnings: 4520, hours: 8.5 },
  { date: '2026-03-06', trips: 5,  earnings: 1850, hours: 4.0 },
  { date: '2026-03-05', trips: 8,  earnings: 3200, hours: 6.1 },
  { date: '2026-03-04', trips: 10, earnings: 4100, hours: 7.8 },
  { date: '2026-03-03', trips: 6,  earnings: 2480, hours: 5.0 },
];

export const rideHistory = [
  {
    id:        'ride-301',
    date:      '2026-03-09T18:22:00',
    pickup:    'Kalawad Road, Rajkot',
    dropoff:   'Race Course Ring Road',
    fare:      420,
    distance:  5.3,
    duration:  18,
    rating:    5,
    tier:      'executive',
    passenger: 'Arjun S.',
  },
  {
    id:        'ride-300',
    date:      '2026-03-09T16:05:00',
    pickup:    'University Road',
    dropoff:   'Astron Chowk',
    fare:      280,
    distance:  3.1,
    duration:  12,
    rating:    5,
    tier:      'economy',
    passenger: 'Priya K.',
  },
  {
    id:        'ride-299',
    date:      '2026-03-09T14:30:00',
    pickup:    'Jubilee Garden',
    dropoff:   'Trikon Baug',
    fare:      350,
    distance:  4.2,
    duration:  15,
    rating:    4,
    tier:      'executive',
    passenger: 'Vikram P.',
  },
  {
    id:        'ride-298',
    date:      '2026-03-09T11:10:00',
    pickup:    'Crystal Mall, Rajkot',
    dropoff:   'Gondal Road',
    fare:      510,
    distance:  7.8,
    duration:  25,
    rating:    5,
    tier:      'premium',
    passenger: 'Nisha D.',
  },
  {
    id:        'ride-297',
    date:      '2026-03-08T20:45:00',
    pickup:    'Airport Road',
    dropoff:   '150 Ft Ring Road',
    fare:      380,
    distance:  4.6,
    duration:  16,
    rating:    5,
    tier:      'executive',
    passenger: 'Kiran M.',
  },
];

export const currentRideRequest = {
  id:           'req-450',
  passenger: {
    name:       'Amit Sharma',
    rating:     4.88,
    trips:      134,
  },
  pickup: {
    label:      'Trikon Baug, Rajkot',
    coords:     [70.8022, 22.3039],
  },
  dropoff: {
    label:      'Race Course Ring Road',
    coords:     [70.7892, 22.2945],
  },
  estimatedFare:  390,
  estimatedKm:    4.8,
  estimatedMins:  16,
  tier:           'executive',
  surgeMultiplier: 1.0,
  expiresInSec:    15,
};
