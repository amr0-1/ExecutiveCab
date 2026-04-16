// ═══════════════════════════════════════════════════════════════════════════
//  GlobalFleetMap.jsx — Live Socket.io-driven admin fleet map
//
//  Features:
//    - 3D low-poly sedan SVG markers for online drivers
//    - Socket.io live sync — markers update in real-time
//    - Active ride route drawing with glowing LineString
//
//  Data Sources:
//    - `fleet:sync` initial   → full driver list on admin connect
//    - `fleet:sync` location  → driver moved → update marker position
//    - `fleet:sync` status    → driver online/offline → add/remove marker
//    - selectedTripIds        → draw route for selected trips
//
//  Props:
//    selectedDriver   {object|null}   fleet driver — triggers map.flyTo()
//    selectedTripIds  {Set<string>}   toggle glowing route threads per trip
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useRef, useState, useCallback } from 'react';
import maplibregl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
maplibregl.accessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
import socketService from '../../services/socketService';
import { getActiveRides } from '../../api/adminApi';
import { ADMIN_CENTER_LOCATION } from '../../utils/mockAdminData';
import './GlobalFleetMap.css';

// ─── MapLibre route source / layer IDs ─────────────────────────────────────
const ROUTE_SOURCE_ID = 'admin-route-source';
const ROUTE_AURA_ID   = 'admin-route-aura';
const ROUTE_CORE_ID   = 'admin-route-core';

// ─── Executive dark-style overrides (mirrors ExecutiveMap.jsx) ────────────
const HIDDEN_LAYER_PATTERNS = [
  'poi', 'transit', 'airport', 'parking', 'place-label',
  'country-label', 'state-label', 'settlement-label',
  'settlement-subdivision-label', 'road-label', 'natural-point-label',
  'waterway-label', 'water-line-label', 'water-point-label',
  'ferry', 'national-park-label',
];

// ─── DOM marker factory — idle / offline sonar dots ──────────────────────
function createFleetMarkerEl(status) {
  const wrapper = document.createElement('div');
  wrapper.className = `fleet-marker fleet-marker--${status}`;

  if (status === 'offline') {
    const core = document.createElement('div');
    core.className = 'fleet-marker__core fleet-marker__core--offline';
    wrapper.appendChild(core);
    return wrapper;
  }

  const pulse1 = document.createElement('div');
  pulse1.className = `fleet-marker__pulse fleet-marker__pulse--${status}`;

  const pulse2 = document.createElement('div');
  pulse2.className = `fleet-marker__pulse fleet-marker__pulse--${status} fleet-marker__pulse--delay`;

  const core = document.createElement('div');
  core.className = `fleet-marker__core fleet-marker__core--${status}`;

  wrapper.appendChild(pulse2);
  wrapper.appendChild(pulse1);
  wrapper.appendChild(core);
  return wrapper;
}

// ─── 3D low-poly executive sedan marker (SVG top-down silhouette) ────────
function createSedanMarkerEl(initAngle) {
  const wrapper = document.createElement('div');
  wrapper.className = 'sedan-marker';

  const rotEl = document.createElement('div');
  rotEl.setAttribute('data-sedan-rotate', '');
  rotEl.style.cssText = [
    'width:28px',
    'height:44px',
    `transform:rotate(${initAngle ?? 0}deg)`,
    'transition:transform 0.22s linear',
    'filter:drop-shadow(0 0 6px rgba(200,191,176,0.72)) drop-shadow(0 0 2px rgba(255,255,255,0.42))',
  ].join(';');

  rotEl.innerHTML = `<svg width="28" height="44" viewBox="0 0 28 44" fill="none" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="15" cy="24" rx="11" ry="18" fill="rgba(0,0,0,0.36)"/>
    <polygon points="14,1 23,8 25,16 25,30 23,37 14,43 5,37 3,30 3,16 5,8" fill="#8a8480"/>
    <polygon points="14,1 5,8 3,16 3,30 5,37 14,43 14,32 8,29 8,14 14,11" fill="#706c68"/>
    <polygon points="14,1 23,8 14,10 5,8" fill="#b4ada6"/>
    <polygon points="14,33 23,37 14,43 5,37" fill="#9a9490"/>
    <polygon points="14,11 21,16 21,29 14,33 7,29 7,16" fill="#c8c0b8"/>
    <polygon points="14,11 21,16 17,18 11,18 7,16" fill="#e4dfd8"/>
    <polygon points="14,13 20,17 20,21 14,21.5 8,21 8,17" fill="rgba(130,190,255,0.38)" stroke="rgba(210,230,255,0.28)" stroke-width="0.4"/>
    <line x1="8" y1="17" x2="7" y2="16" stroke="rgba(0,0,0,0.4)" stroke-width="0.8"/>
    <line x1="20" y1="17" x2="21" y2="16" stroke="rgba(0,0,0,0.4)" stroke-width="0.8"/>
    <polygon points="14,28 20,26 21,29 14,33 7,29 8,26" fill="rgba(90,140,210,0.28)"/>
    <line x1="14" y1="2" x2="14" y2="11" stroke="rgba(255,255,255,0.10)" stroke-width="0.5"/>
    <line x1="14" y1="33" x2="14" y2="42" stroke="rgba(0,0,0,0.22)" stroke-width="0.5"/>
    <ellipse cx="8.5" cy="4.5" rx="2.6" ry="1.5" fill="#fff9e8"/>
    <ellipse cx="8.5" cy="4.5" rx="4.2" ry="2.6" fill="rgba(255,248,180,0.17)"/>
    <ellipse cx="19.5" cy="4.5" rx="2.6" ry="1.5" fill="#fff9e8"/>
    <ellipse cx="19.5" cy="4.5" rx="4.2" ry="2.6" fill="rgba(255,248,180,0.17)"/>
    <rect x="5" y="38.5" width="5" height="2.2" rx="0.8" fill="#ff1a1a"/>
    <ellipse cx="7.5" cy="39.6" rx="4.2" ry="2.2" fill="rgba(255,26,26,0.17)"/>
    <rect x="18" y="38.5" width="5" height="2.2" rx="0.8" fill="#ff1a1a"/>
    <ellipse cx="20.5" cy="39.6" rx="4.2" ry="2.2" fill="rgba(255,26,26,0.17)"/>
    <ellipse cx="4.5" cy="12.5" rx="2.8" ry="2" fill="#141414" stroke="#2a2a2a" stroke-width="0.4"/>
    <ellipse cx="23.5" cy="12.5" rx="2.8" ry="2" fill="#141414" stroke="#2a2a2a" stroke-width="0.4"/>
    <ellipse cx="4.5" cy="31" rx="2.8" ry="2" fill="#141414" stroke="#2a2a2a" stroke-width="0.4"/>
    <ellipse cx="23.5" cy="31" rx="2.8" ry="2" fill="#141414" stroke="#2a2a2a" stroke-width="0.4"/>
  </svg>`;

  wrapper.appendChild(rotEl);
  return wrapper;
}

// ─── Route layer setup helper ─────────────────────────────────────────────
function setupRouteLayers(map) {
  // Add route source
  if (!map.getSource(ROUTE_SOURCE_ID)) {
    map.addSource(ROUTE_SOURCE_ID, {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });
  }

  // Aura glow layer — thick, blurred, champagne platinum
  if (!map.getLayer(ROUTE_AURA_ID)) {
    map.addLayer({
      id:     ROUTE_AURA_ID,
      type:   'line',
      source: ROUTE_SOURCE_ID,
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color':   '#e8e0d0',
        'line-width':   12,
        'line-blur':    8,
        'line-opacity': 0.6,
      },
    });
  }

  // Core laser line — razor-thin pure white
  if (!map.getLayer(ROUTE_CORE_ID)) {
    map.addLayer({
      id:     ROUTE_CORE_ID,
      type:   'line',
      source: ROUTE_SOURCE_ID,
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color':   '#ffffff',
        'line-width':   3,
        'line-blur':    0,
        'line-opacity': 1,
      },
    });
  }
}

// ─── Component ────────────────────────────────────────────────────────────
export default function GlobalFleetMap({ selectedDriver, selectedTripIds = new Set() }) {
  const containerRef     = useRef(null);
  const mapRef           = useRef(null);
  const markersRef       = useRef({});
  const prevSelectedRef  = useRef(null);
  const fleetDataRef     = useRef({});
  const routesDataRef    = useRef({});
  const [mapLoaded, setMapLoaded] = useState(false);
  const [driverCount, setDriverCount] = useState(0);

  // ── Fetch active rides and extract route geometries ─────────────────────
  const fetchRideRoutes = useCallback(async () => {
    try {
      const data = await getActiveRides();
      const rides = data.rides ?? [];
      
      const routes = {};
      rides.forEach((ride) => {
        const rideId = ride._id?.toString();
        if (!rideId) return;

        // Extract route geometry from ride
        const geometry = ride.route_geometry;
        if (geometry && geometry.coordinates && geometry.coordinates.length > 0) {
          routes[rideId] = {
            coordinates: geometry.coordinates,
            pickup: ride.pickup_location?.coordinates,
            dropoff: ride.dropoff_location?.coordinates,
            status: ride.status,
          };
        }
      });

      routesDataRef.current = routes;
      return routes;
    } catch (err) {
      console.warn('[GlobalFleetMap] Failed to fetch ride routes:', err.message);
      return {};
    }
  }, []);

  // ── Update route layers on map ─────────────────────────────────────────
  const updateRouteLayers = useCallback((activeTripIds) => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    const source = map.getSource(ROUTE_SOURCE_ID);
    if (!source) return;

    const features = [];
    activeTripIds.forEach((tripId) => {
      const route = routesDataRef.current[tripId];
      if (route && route.coordinates && route.coordinates.length > 0) {
        features.push({
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: route.coordinates,
          },
          properties: {
            tripId,
            status: route.status,
          },
        });
      }
    });

    source.setData({
      type: 'FeatureCollection',
      features,
    });
  }, [mapLoaded]);

  // ── Map initialisation (runs once on mount) ───────────────────────────
  useEffect(() => {
    if (mapRef.current) return;

    const map = new maplibregl.Map({
      container:    containerRef.current,
      style:        'mapbox://styles/mapbox/dark-v11',
      center:       ADMIN_CENTER_LOCATION,
      zoom:         12.5,
      pitch:        0,
      bearing:      0,
      antialias:    true,
      interactive:  true,
      dragPan:      true,
      scrollZoom:   true,
      touchZoomRotate: true,
    });

    mapRef.current = map;

    map.on('load', () => {
      // Setup route layers
      setupRouteLayers(map);

      setMapLoaded(true);

      // Initial fetch of ride routes
      fetchRideRoutes();
    });

    return () => {
      Object.values(markersRef.current).forEach((m) => m.remove());
      markersRef.current = {};
      fleetDataRef.current = {};
      routesDataRef.current = {};
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // ── Socket.io fleet sync — real-time driver state ─────────────────────
  useEffect(() => {
    if (!mapLoaded) return;

    const map = mapRef.current;
    if (!map) return;

    socketService.connect();

    const handleFleetSync = (data) => {
      if (!data) return;

      if (data.type === 'initial' && Array.isArray(data.drivers)) {
        Object.values(markersRef.current).forEach((m) => m.remove());
        markersRef.current = {};
        fleetDataRef.current = {};

        data.drivers.forEach((driver) => {
          const driverId = (driver._id || driver.id)?.toString();
          if (!driverId) return;

          const coords = driver.current_location?.coordinates;
          if (!coords || coords.length < 2) return;

          fleetDataRef.current[driverId] = {
            coordinates: coords,
            name: driver.name ?? 'Driver',
            isOnline: driver.driver_profile?.is_online ?? true,
            isAvailable: driver.driver_profile?.is_available ?? true,
          };

          const el = createSedanMarkerEl(0);
          const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
            .setLngLat(coords)
            .addTo(map);
          markersRef.current[driverId] = marker;
        });

        setDriverCount(Object.keys(markersRef.current).length);
      }

      if (data.type === 'location' && data.driverId) {
        const driverId = data.driverId.toString();
        const coords = data.coordinates;

        if (!coords || coords.length < 2) return;

        if (!fleetDataRef.current[driverId]) {
          fleetDataRef.current[driverId] = {
            coordinates: coords,
            name: data.name ?? 'Driver',
            isOnline: true,
            isAvailable: data.isAvailable ?? true,
          };
        } else {
          fleetDataRef.current[driverId].coordinates = coords;
        }

        const existingMarker = markersRef.current[driverId];
        if (existingMarker) {
          existingMarker.setLngLat(coords);

          if (data.heading !== undefined && data.heading !== null) {
            const rotEl = existingMarker.getElement().querySelector('[data-sedan-rotate]');
            if (rotEl) rotEl.style.transform = `rotate(${data.heading}deg)`;
          }
        } else {
          const el = createSedanMarkerEl(data.heading || 0);
          const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
            .setLngLat(coords)
            .addTo(map);
          markersRef.current[driverId] = marker;
          setDriverCount((c) => c + 1);
        }
      }

      if (data.type === 'status' && data.driverId) {
        const driverId = data.driverId.toString();

        if (!data.isOnline) {
          const marker = markersRef.current[driverId];
          if (marker) {
            marker.remove();
            delete markersRef.current[driverId];
            delete fleetDataRef.current[driverId];
            setDriverCount((c) => Math.max(0, c - 1));
          }
        } else {
          if (data.coordinates && data.coordinates.length >= 2 && !markersRef.current[driverId]) {
            fleetDataRef.current[driverId] = {
              coordinates: data.coordinates,
              name: data.name ?? 'Driver',
              isOnline: true,
              isAvailable: data.isAvailable ?? true,
            };

            const el = createSedanMarkerEl(0);
            const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
              .setLngLat(data.coordinates)
              .addTo(map);
            markersRef.current[driverId] = marker;
            setDriverCount((c) => c + 1);
          }
        }
      }
    };

    const unsub = socketService.onFleetSync(handleFleetSync);

    return () => unsub();
  }, [mapLoaded]);

  // ── Handle selectedTripIds changes — draw routes ───────────────────────
  useEffect(() => {
    if (!mapLoaded) return;

    // Convert Set to Array for iteration
    const tripIdsArray = Array.from(selectedTripIds);
    updateRouteLayers(new Set(tripIdsArray));

    // If there's a selected trip, fly to fit the route bounds
    if (tripIdsArray.length > 0) {
      const map = mapRef.current;
      if (!map) return;

      const bounds = new maplibregl.LngLatBounds();
      let hasValidCoords = false;

      tripIdsArray.forEach((tripId) => {
        const route = routesDataRef.current[tripId];
        if (route && route.coordinates && route.coordinates.length > 0) {
          route.coordinates.forEach((coord) => {
            bounds.extend(coord);
            hasValidCoords = true;
          });
        }
      });

      if (hasValidCoords) {
        map.fitBounds(bounds, {
          padding: { top: 80, bottom: 80, left: 80, right: 80 },
          duration: 1000,
        });
      }
    }
  }, [selectedTripIds, mapLoaded, updateRouteLayers]);

  // ── Fly to selected driver ────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedDriver) return;

    if (prevSelectedRef.current && prevSelectedRef.current !== selectedDriver.id) {
      const prevMarker = markersRef.current[prevSelectedRef.current];
      prevMarker?.getElement().classList.remove('fleet-marker--selected', 'sedan-marker--selected');
    }

    const driverId = (selectedDriver._id || selectedDriver.id)?.toString();
    const marker = markersRef.current[driverId];
    marker?.getElement().classList.add('sedan-marker--selected');
    prevSelectedRef.current = driverId;

    const driverData = fleetDataRef.current[driverId];
    const center = driverData?.coordinates || selectedDriver.location || ADMIN_CENTER_LOCATION;

    map.flyTo({ center, zoom: 15.8, speed: 1.3, curve: 1.4, essential: true });
  }, [selectedDriver]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div
        ref={containerRef}
        className="fleet-map-canvas"
        aria-label="Global fleet map — live operations"
        style={{ width: '100%', height: '100%' }}
      />

      {/* ── Live driver count badge ────────────────────────────────────── */}
      <div className="fleet-map-live-badge" style={{
        position: 'absolute', top: 12, left: 12,
        padding: '6px 14px', borderRadius: 8,
        background: 'rgba(20,20,20,0.85)', backdropFilter: 'blur(12px)',
        border: '1px solid rgba(200,191,176,0.15)',
        color: 'rgba(200,191,176,0.8)',
        fontFamily: "'Inter', sans-serif", fontSize: 11,
        fontWeight: 600, letterSpacing: '0.06em',
        display: 'flex', alignItems: 'center', gap: 8,
        zIndex: 10,
      }}>
        <span style={{
          width: 7, height: 7, borderRadius: '50%',
          background: driverCount > 0 ? '#4caf50' : '#888',
          boxShadow: driverCount > 0 ? '0 0 8px rgba(76,175,80,0.6)' : 'none',
        }} />
        {driverCount} DRIVER{driverCount !== 1 ? 'S' : ''} LIVE
      </div>

      {/* ── Selected routes indicator ──────────────────────────────────── */}
      {selectedTripIds.size > 0 && (
        <div className="fleet-map-live-badge" style={{
          position: 'absolute', top: 12, right: 12,
          padding: '6px 14px', borderRadius: 8,
          background: 'rgba(20,20,20,0.85)', backdropFilter: 'blur(12px)',
          border: '1px solid rgba(74, 222, 128, 0.25)',
          color: 'rgba(74, 222, 128, 0.90)',
          fontFamily: "'JetBrains Mono', monospace", fontSize: 10,
          fontWeight: 600, letterSpacing: '0.06em',
          display: 'flex', alignItems: 'center', gap: 6,
          zIndex: 10,
        }}>
          <span style={{
            width: 6, height: 6, borderRadius: '50%',
            background: '#4ade80',
            boxShadow: '0 0 6px rgba(74, 222, 128, 0.6)',
          }} />
          {selectedTripIds.size} ROUTE{selectedTripIds.size !== 1 ? 'S' : ''} ACTIVE
        </div>
      )}
    </div>
  );
}
