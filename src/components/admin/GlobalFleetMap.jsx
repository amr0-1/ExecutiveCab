// ═══════════════════════════════════════════════════════════════════════════
//  GlobalFleetMap.jsx — Live Socket.io-driven admin fleet map
//
//  Phase 1: Idle / offline fleet markers — Champagne/Platinum sonar dots
//  Phase 2: 3D low-poly sedan SVG markers for online drivers
//  Phase 3: Socket.io live sync — markers update in real-time
//
//  Data Sources:
//    - `fleet:sync` initial   → full driver list on admin connect
//    - `fleet:sync` location  → driver moved → update marker position
//    - `fleet:sync` status    → driver online/offline → add/remove marker
//    - DEMAND_HEATMAP (mock)  → heatmap toggle (no API yet)
//
//  Props:
//    selectedDriver   {object|null}   fleet driver — triggers map.flyTo()
//    selectedTripIds  {Set<string>}   toggle glowing route threads per trip
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useRef, useState } from 'react';
import maplibregl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
maplibregl.accessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
import socketService from '../../services/socketService';
import {
  ADMIN_CENTER_LOCATION,
  ADMIN_CENTER_LOCATION,
} from '../../utils/mockAdminData';
import './GlobalFleetMap.css';


// ─── Executive dark-style overrides (mirrors ExecutiveMap.jsx) ────────────
const STYLE_OVERRIDES = [
  { layer: 'land',                    paint: { 'background-color': '#000000' } },
  { layer: 'landcover',               paint: { 'fill-color':       '#000000' } },
  { layer: 'national-park',           paint: { 'fill-color':       '#060606' } },
  { layer: 'landuse',                 paint: { 'fill-color':       '#080808' } },
  { layer: 'water',                   paint: { 'fill-color':       '#0a0a0a' } },
  { layer: 'water-shadow',            paint: { 'fill-color':       '#0a0a0a' } },
  { layer: 'road-motorway-trunk',     paint: { 'line-color':       '#383838' } },
  { layer: 'road-primary',            paint: { 'line-color':       '#2c2c2c' } },
  { layer: 'road-secondary-tertiary', paint: { 'line-color':       '#242424' } },
  { layer: 'road-street',             paint: { 'line-color':       '#1e1e1e' } },
  { layer: 'road-minor',              paint: { 'line-color':       '#1a1a1a' } },
  { layer: 'road-path',               paint: { 'line-color':       '#161616' } },
  { layer: 'building',                paint: { 'fill-color': '#0d0d0d', 'fill-opacity': 0.8 } },
];

// Layer id sub-strings to hide (POIs + labels we don't need on the ops canvas)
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

  // Animated: two staggered pulse rings + solid core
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

// ─── Heatmap layer constants ─────────────────────────────────────────────
const HEATMAP_SOURCE_ID = 'demand-heatmap-src';
const HEATMAP_LAYER_ID  = 'demand-heatmap-layer';

// ─── Component ────────────────────────────────────────────────────────────
export default function GlobalFleetMap({ selectedDriver, selectedTripIds = new Set() }) {
  const containerRef    = useRef(null);
  const mapRef          = useRef(null);
  const markersRef      = useRef({});       // driverId → MapboxMarker (sonar dot or sedan)
  const prevSelectedRef = useRef(null);
  const fleetDataRef    = useRef({});       // driverId → { coordinates, name, isOnline, isAvailable }
  const [mapLoaded,    setMapLoaded]    = useState(false);
  const [showHeatmap,  setShowHeatmap]  = useState(false);
  const [driverCount,  setDriverCount]  = useState(0);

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
      map.getStyle().layers.forEach((l) => {
        const id = l.id.toLowerCase();
        const shouldHide = HIDDEN_LAYER_PATTERNS.some(
          (p) => id.startsWith(p) || id.includes(p)
        );
        // if (shouldHide) map.setLayoutProperty(l.id, 'visibility', 'none');
      });

      setMapLoaded(true);
    });

    return () => {
      Object.values(markersRef.current).forEach((m) => m.remove());
      markersRef.current    = {};
      fleetDataRef.current  = {};
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // ── Socket.io fleet sync — real-time driver state ─────────────────────
  useEffect(() => {
    if (!mapLoaded) return;

    const map = mapRef.current;
    if (!map) return;

    // Connect socket if not already connected
    socketService.connect();

    const handleFleetSync = (data) => {
      if (!data) return;

      // ── Initial sync: full driver roster ────────────────────────────────
      if (data.type === 'initial' && Array.isArray(data.drivers)) {
        // Clear existing markers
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
            name: driver.name,
            isOnline: driver.driver_profile?.is_online ?? true,
            isAvailable: driver.driver_profile?.is_available ?? true,
          };

          // Create sedan marker for online drivers
          const el = createSedanMarkerEl(0);
          const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
            .setLngLat(coords)
            .addTo(map);
          markersRef.current[driverId] = marker;
        });

        setDriverCount(Object.keys(markersRef.current).length);
        console.log(`[GlobalFleetMap] Initial fleet sync: ${data.drivers.length} online drivers`);
      }

      // ── Location update: driver moved ───────────────────────────────────
      if (data.type === 'location' && data.driverId) {
        const driverId = data.driverId.toString();
        const coords = data.coordinates;

        if (!coords || coords.length < 2) return;

        // Update stored state
        if (!fleetDataRef.current[driverId]) {
          fleetDataRef.current[driverId] = {
            coordinates: coords,
            name: data.name || 'Driver',
            isOnline: true,
            isAvailable: data.isAvailable ?? true,
          };
        } else {
          fleetDataRef.current[driverId].coordinates = coords;
        }

        // Update or create marker
        const existingMarker = markersRef.current[driverId];
        if (existingMarker) {
          existingMarker.setLngLat(coords);

          // Update heading rotation if available
          if (data.heading !== undefined && data.heading !== null) {
            const rotEl = existingMarker.getElement().querySelector('[data-sedan-rotate]');
            if (rotEl) rotEl.style.transform = `rotate(${data.heading}deg)`;
          }
        } else {
          // New driver appeared — create sedan marker
          const el = createSedanMarkerEl(data.heading || 0);
          const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
            .setLngLat(coords)
            .addTo(map);
          markersRef.current[driverId] = marker;
          setDriverCount((c) => c + 1);
        }
      }

      // ── Status update: driver online/offline ────────────────────────────
      if (data.type === 'status' && data.driverId) {
        const driverId = data.driverId.toString();

        if (!data.isOnline) {
          // Driver went offline — remove marker
          const marker = markersRef.current[driverId];
          if (marker) {
            marker.remove();
            delete markersRef.current[driverId];
            delete fleetDataRef.current[driverId];
            setDriverCount((c) => Math.max(0, c - 1));
          }
        } else {
          // Driver came online — add marker if we have coordinates
          if (data.coordinates && data.coordinates.length >= 2 && !markersRef.current[driverId]) {
            fleetDataRef.current[driverId] = {
              coordinates: data.coordinates,
              name: data.name || 'Driver',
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
      
      // Update heatmap if visible
      if (showHeatmap) {
        const heatmapData = {
          type: 'FeatureCollection',
          features: Object.values(fleetDataRef.current).map((d) => ({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: d.coordinates },
            properties: { weight: 1 },
          })),
        };
        const src = map.getSource(HEATMAP_SOURCE_ID);
        if (src) src.setData(heatmapData);
      }
    };

    const unsub = socketService.onFleetSync(handleFleetSync);

    return () => unsub();
  }, [mapLoaded]);

  // ── Fly to selected driver ────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedDriver) return;

    // Remove highlight from previously selected marker
    if (prevSelectedRef.current && prevSelectedRef.current !== selectedDriver.id) {
      const prevMarker = markersRef.current[prevSelectedRef.current];
      prevMarker?.getElement().classList.remove('fleet-marker--selected', 'sedan-marker--selected');
    }

    const driverId = (selectedDriver._id || selectedDriver.id)?.toString();
    const marker = markersRef.current[driverId];
    marker?.getElement().classList.add('sedan-marker--selected');
    prevSelectedRef.current = driverId;

    // Fly to driver's current position
    const driverData = fleetDataRef.current[driverId];
    const center = driverData?.coordinates || selectedDriver.location || ADMIN_CENTER_LOCATION;

    map.flyTo({ center, zoom: 15.8, speed: 1.3, curve: 1.4, essential: true });
  }, [selectedDriver]);

  // ── Add / remove demand heatmap layer (still mock data) ────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    if (showHeatmap) {
      const activeDriversGeoJSON = {
        type: 'FeatureCollection',
        features: Object.values(fleetDataRef.current).map((d) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: d.coordinates },
          properties: { weight: 1 },
        })),
      };

      // Add GeoJSON source (idempotent guard)
      if (!map.getSource(HEATMAP_SOURCE_ID)) {
        map.addSource(HEATMAP_SOURCE_ID, {
          type: 'geojson',
          data: activeDriversGeoJSON,
        });
      } else {
        map.getSource(HEATMAP_SOURCE_ID).setData(activeDriversGeoJSON);
      }

      if (!map.getLayer(HEATMAP_LAYER_ID)) {
        map.addLayer(
          {
            id:     HEATMAP_LAYER_ID,
            type:   'heatmap',
            source: HEATMAP_SOURCE_ID,
            maxzoom: 16,
            paint: {
              'heatmap-weight': [
                'interpolate', ['linear'],
                ['get', 'weight'],
                0, 0,
                1, 1,
              ],
              'heatmap-intensity': [
                'interpolate', ['linear'], ['zoom'],
                10, 0.8,
                14, 2.2,
              ],
              'heatmap-color': [
                'interpolate', ['linear'],
                ['heatmap-density'],
                0,    'rgba(0,0,0,0)',
                0.10, 'rgba(80,0,10,0.55)',
                0.28, 'rgba(160,10,20,0.72)',
                0.46, 'rgba(200,40,10,0.82)',
                0.62, 'rgba(230,100,0,0.88)',
                0.78, 'rgba(240,170,0,0.92)',
                1.0,  'rgba(255,220,60,1.0)',
              ],
              'heatmap-radius': [
                'interpolate', ['linear'], ['zoom'],
                10, 18,
                13, 32,
                15, 48,
              ],
              'heatmap-opacity': [
                'interpolate', ['linear'], ['zoom'],
                12, 0.82,
                15, 0.30,
              ],
            },
          },
          'gl-draw-polygon-fill-inactive.cold',
        );
      }
    } else {
      if (map.getLayer(HEATMAP_LAYER_ID))  map.removeLayer(HEATMAP_LAYER_ID);
      if (map.getSource(HEATMAP_SOURCE_ID)) map.removeSource(HEATMAP_SOURCE_ID);
    }
  }, [showHeatmap, mapLoaded]);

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

      {/* ── Demand Heatmap toggle — top-right HUD button ─────────────── */}
      <button
        type="button"
        className={`heatmap-toggle${showHeatmap ? ' heatmap-toggle--active' : ''}`}
        onClick={() => setShowHeatmap((v) => !v)}
        aria-pressed={showHeatmap}
        aria-label={showHeatmap ? 'Hide demand heatmap' : 'Show demand heatmap'}
      >
        <span className="heatmap-toggle__dot" aria-hidden="true" />
        <span className="heatmap-toggle__label">
          {showHeatmap ? 'HIDE' : 'SHOW'} DEMAND HEATMAP
        </span>
      </button>
    </div>
  );
}
