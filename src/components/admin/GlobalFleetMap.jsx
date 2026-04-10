// ═══════════════════════════════════════════════════════════════════════════
//  GlobalFleetMap.jsx — Phase 2 · Full-bleed MapLibre GL JS admin fleet map
//
//  Phase 1 (retained):
//    • idle / offline fleet markers — Champagne/Platinum sonar dots
//
//  Phase 2 additions:
//    • 3D low-poly executive sedan replaces radar dot for every on-trip driver
//    • requestAnimationFrame loop simultaneously drives all 4 sedans along
//      their routes using ADMIN_LIVE_GPS_STREAM speed config + sub-segment
//      linear interpolation for glass-smooth movement
//    • Two-layer glowing route threads for trips selected in ActiveTripsPanel:
//        Layer 1 — Blurred champagne metallic aura  (width 11, blur 9)
//        Layer 2 — Crisp white core spine           (width 1.8)
//
//  Props:
//    selectedDriver   {object|null}   fleet driver — triggers map.flyTo()
//    selectedTripIds  {Set<string>}   toggle glowing route threads per trip
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useRef, useState } from 'react';
import maplibregl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
maplibregl.accessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
import {
  FLEET_ROSTER,
  ADMIN_CENTER_LOCATION,
  ACTIVE_TRIPS,
  ADMIN_LIVE_GPS_STREAM,
  DEMAND_HEATMAP,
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

// ─── Set of driver IDs currently assigned to an active trip ──────────────
const ACTIVE_DRIVER_IDS = new Set(ACTIVE_TRIPS.map((t) => t.driverId));

// ─── DOM marker factory — idle / offline sonar dots (Phase 1) ────────────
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

// ─── 3D low-poly executive sedan marker (Phase 2) ────────────────────────
//
//  A top-down angular SVG silhouette with multi-face body shading,
//  lit headlights, tail-light bleed and wheel wells.
//
//  The inner div carries [data-sedan-rotate] so the RAF loop can update
//  style.transform for smooth heading without touching the outer wrapper.
//
//  Flat polygon fills (no <linearGradient> with shared IDs) prevent visual
//  corruption when multiple sedan markers exist simultaneously on the map.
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

  // All SVG fills are inline — no shared gradient IDs = no multi-marker conflicts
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

// ─── Component ────────────────────────────────────────────────────────────
// ─── Heatmap layer constants ─────────────────────────────────────────────
const HEATMAP_SOURCE_ID = 'demand-heatmap-src';
const HEATMAP_LAYER_ID  = 'demand-heatmap-layer';

export default function GlobalFleetMap({ selectedDriver, selectedTripIds = new Set() }) {
  const containerRef    = useRef(null);
  const mapRef          = useRef(null);
  const markersRef      = useRef({});       // idle + offline sonar markers
  const tripMarkersRef  = useRef({});       // 3D sedan markers keyed by tripId
  const prevSelectedRef = useRef(null);     // previously highlighted driver id
  const animStateRef    = useRef({});       // { [tripId]: { posIndex, subT } }
  const rafRef          = useRef(null);
  const lastTimeRef     = useRef(null);
  const [mapLoaded,    setMapLoaded]    = useState(false);
  const [showHeatmap,  setShowHeatmap]  = useState(false);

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
      // — Style overrides: strip POIs, darken roads to machined-metal palette
      // Disabled to increase map detailed view
      // STYLE_OVERRIDES.forEach(({ layer, paint }) => {
      //   if (map.getLayer(layer)) {
      //     Object.entries(paint).forEach(([prop, val]) =>
      //       map.setPaintProperty(layer, prop, val)
      //     );
      //   }
      // });

      map.getStyle().layers.forEach((l) => {
        const id = l.id.toLowerCase();
        const shouldHide = HIDDEN_LAYER_PATTERNS.some(
          (p) => id.startsWith(p) || id.includes(p)
        );
        // if (shouldHide) map.setLayoutProperty(l.id, 'visibility', 'none');
      });

      // — Place idle / offline fleet markers (on-trip drivers get sedan below)
      FLEET_ROSTER.forEach((driver) => {
        if (ACTIVE_DRIVER_IDS.has(driver.id)) return;
        const el     = createFleetMarkerEl(driver.status);
        const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat(driver.location)
          .addTo(map);
        markersRef.current[driver.id] = marker;
      });

      // — Place 3D sedan markers + seed animation state for each active trip
      ACTIVE_TRIPS.forEach((trip) => {
        const posIndex = trip.currentPositionIndex;
        animStateRef.current[trip.tripId] = { posIndex, subT: 0 };

        const from   = trip.route[posIndex];
        const to     = trip.route[Math.min(posIndex + 1, trip.route.length - 1)];
        const initAngle = Math.atan2(to[0] - from[0], to[1] - from[1]) * (180 / Math.PI);

        const el     = createSedanMarkerEl(initAngle);
        const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat(from)
          .addTo(map);
        tripMarkersRef.current[trip.tripId] = marker;
      });

      // ── requestAnimationFrame animation loop ───────────────────────────
      //  Runs continuously; moves each sedan along its route via sub-segment
      //  linear interpolation driven by ADMIN_LIVE_GPS_STREAM speed values.
      function tick(timestamp) {
        if (!lastTimeRef.current) lastTimeRef.current = timestamp;
        // Cap dt to 100 ms to prevent large position jumps after tab switches
        const dt = Math.min(timestamp - lastTimeRef.current, 100);
        lastTimeRef.current = timestamp;

        ACTIVE_TRIPS.forEach((trip) => {
          const stream = ADMIN_LIVE_GPS_STREAM[trip.tripId];
          const state  = animStateRef.current[trip.tripId];
          if (!stream || !state) return;

          const route    = trip.route;
          const segCount = route.length - 1;
          if (state.posIndex >= segCount) return; // sedan reached destination

          // Advance fractional progress along current segment
          state.subT += (stream.advancePerTick / 800) * dt;

          // Roll over to next segment(s) when subT exceeds 1.0
          while (state.subT >= 1.0 && state.posIndex < segCount - 1) {
            state.subT   -= 1.0;
            state.posIndex += 1;
          }
          if (state.posIndex >= segCount - 1) {
            state.subT = Math.min(state.subT, 1.0);
          }

          const from = route[state.posIndex];
          const to   = route[Math.min(state.posIndex + 1, segCount)];

          // Linear interpolation between waypoints
          const lng = from[0] + (to[0] - from[0]) * state.subT;
          const lat = from[1] + (to[1] - from[1]) * state.subT;

          // Heading: atan2(Δlng, Δlat) gives bearing from north in degrees
          const angle = Math.atan2(to[0] - from[0], to[1] - from[1]) * (180 / Math.PI);

          const marker = tripMarkersRef.current[trip.tripId];
          if (marker) {
            marker.setLngLat([lng, lat]);
            const rotEl = marker.getElement().querySelector('[data-sedan-rotate]');
            if (rotEl) rotEl.style.transform = `rotate(${angle}deg)`;
          }
        });

        rafRef.current = requestAnimationFrame(tick);
      }

      rafRef.current = requestAnimationFrame(tick);
      setMapLoaded(true);
    });

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current      = null;
      lastTimeRef.current = null;
      Object.values(markersRef.current).forEach((m) => m.remove());
      Object.values(tripMarkersRef.current).forEach((m) => m.remove());
      markersRef.current    = {};
      tripMarkersRef.current = {};
      animStateRef.current  = {};
      map.remove();
      mapRef.current = null;
    };
  }, []); // singleton — intentionally empty deps

  // ── Fly to selected driver ────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedDriver) return;

    // Remove highlight from previously selected marker
    if (prevSelectedRef.current && prevSelectedRef.current !== selectedDriver.id) {
      const prevFleet = markersRef.current[prevSelectedRef.current];
      const prevTrip  = ACTIVE_TRIPS.find((t) => t.driverId === prevSelectedRef.current);
      const prevSedan = prevTrip ? tripMarkersRef.current[prevTrip.tripId] : null;
      prevFleet?.getElement().classList.remove('fleet-marker--selected');
      prevSedan?.getElement().classList.remove('sedan-marker--selected');
    }

    // Highlight new selection
    const fleetMarker = markersRef.current[selectedDriver.id];
    const activeTrip  = ACTIVE_TRIPS.find((t) => t.driverId === selectedDriver.id);
    const sedanMarker = activeTrip ? tripMarkersRef.current[activeTrip.tripId] : null;
    fleetMarker?.getElement().classList.add('fleet-marker--selected');
    sedanMarker?.getElement().classList.add('sedan-marker--selected');
    prevSelectedRef.current = selectedDriver.id;

    // For on-trip drivers fly to their current animated position, not static roster location
    let center = selectedDriver.location;
    if (activeTrip) {
      const state = animStateRef.current[activeTrip.tripId];
      if (state) {
        const route = activeTrip.route;
        const from  = route[state.posIndex];
        const to    = route[Math.min(state.posIndex + 1, route.length - 1)];
        center = [
          from[0] + (to[0] - from[0]) * state.subT,
          from[1] + (to[1] - from[1]) * state.subT,
        ];
      }
    }

    map.flyTo({ center, zoom: 15.8, speed: 1.3, curve: 1.4, essential: true });
  }, [selectedDriver]);

  // ── Render / remove glowing route threads for selected trips ──────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    // Tear down all existing route layers + sources cleanly
    ACTIVE_TRIPS.forEach((trip) => {
      const coreId = `route-core-${trip.tripId}`;
      const auraId = `route-aura-${trip.tripId}`;
      const srcId  = `route-src-${trip.tripId}`;
      if (map.getLayer(coreId)) map.removeLayer(coreId);
      if (map.getLayer(auraId)) map.removeLayer(auraId);
      if (map.getSource(srcId)) map.removeSource(srcId);
    });

    // Re-add two-layer glowing thread for every currently selected trip
    selectedTripIds.forEach((tripId) => {
      const trip = ACTIVE_TRIPS.find((t) => t.tripId === tripId);
      if (!trip) return;

      const srcId  = `route-src-${tripId}`;
      const auraId = `route-aura-${tripId}`;
      const coreId = `route-core-${tripId}`;

      map.addSource(srcId, {
        type: 'geojson',
        data: {
          type:     'Feature',
          geometry: { type: 'LineString', coordinates: trip.route },
          properties: {},
        },
      });

      // Layer 1 — Blurred champagne metallic aura
      map.addLayer({
        id:     auraId,
        type:   'line',
        source: srcId,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color':   '#c8bfb0',
          'line-width':   11,
          'line-blur':    9,
          'line-opacity': 0.38,
        },
      });

      // Layer 2 — Crisp white core spine
      map.addLayer({
        id:     coreId,
        type:   'line',
        source: srcId,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color':   '#ffffff',
          'line-width':   1.8,
          'line-opacity': 0.84,
        },
      });
    });
  }, [selectedTripIds, mapLoaded]);

  // ── Add / remove demand heatmap layer ──────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    if (showHeatmap) {
      // Add GeoJSON source (idempotent guard)
      if (!map.getSource(HEATMAP_SOURCE_ID)) {
        map.addSource(HEATMAP_SOURCE_ID, {
          type: 'geojson',
          data: DEMAND_HEATMAP,
        });
      }

      if (!map.getLayer(HEATMAP_LAYER_ID)) {
        map.addLayer(
          {
            id:     HEATMAP_LAYER_ID,
            type:   'heatmap',
            source: HEATMAP_SOURCE_ID,
            maxzoom: 16,
            paint: {
              // Point weight from feature property (0–1)
              'heatmap-weight': [
                'interpolate', ['linear'],
                ['get', 'weight'],
                0, 0,
                1, 1,
              ],
              // Intensity scales with zoom
              'heatmap-intensity': [
                'interpolate', ['linear'], ['zoom'],
                10, 0.8,
                14, 2.2,
              ],
              // Dark crimson → amber → bright gold gradient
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
              // Radius widens with zoom
              'heatmap-radius': [
                'interpolate', ['linear'], ['zoom'],
                10, 18,
                13, 32,
                15, 48,
              ],
              // Fade out at high zoom — individual markers take over
              'heatmap-opacity': [
                'interpolate', ['linear'], ['zoom'],
                12, 0.82,
                15, 0.30,
              ],
            },
          },
          // Insert below sedan markers so sedans are always on top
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
        aria-label="Global fleet map — Rajkot operations"
        style={{ width: '100%', height: '100%' }}
      />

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
