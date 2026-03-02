import { useEffect, useRef, useCallback } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  DEFAULT_LOCATION,
  NEARBY_DRIVERS,
  TRIP_ROUTE,
} from '../utils/mockData';

// ─── Aliases so the rest of the file requires zero renaming ───────────────────
const NYC_CENTER        = DEFAULT_LOCATION;
const MOCK_ROUTE_COORDS = TRIP_ROUTE;

// ─── GLB model path ───────────────────────────────────────────────────────────
const MODEL_URL = '/models/generic_lowpoly_sedan.glb';

// ─── Custom map style layers (strip POIs, executive palette) ────────────────────
const EXEC_STYLE_OVERRIDES = [
  { layer: 'land',                    paint: { 'background-color': '#000000' } },
  { layer: 'landcover',               paint: { 'fill-color': '#000000' } },
  { layer: 'national-park',           paint: { 'fill-color': '#060606' } },
  { layer: 'landuse',                 paint: { 'fill-color': '#080808' } },
  { layer: 'water',                   paint: { 'fill-color': '#0a0a0a' } },
  { layer: 'water-shadow',            paint: { 'fill-color': '#0a0a0a' } },
  { layer: 'road-motorway-trunk',     paint: { 'line-color': '#383838' } },
  { layer: 'road-primary',            paint: { 'line-color': '#2c2c2c' } },
  { layer: 'road-secondary-tertiary', paint: { 'line-color': '#242424' } },
  { layer: 'road-street',             paint: { 'line-color': '#1e1e1e' } },
  { layer: 'road-minor',              paint: { 'line-color': '#1a1a1a' } },
  { layer: 'road-path',               paint: { 'line-color': '#161616' } },
  { layer: 'building',                paint: { 'fill-color': '#0d0d0d', 'fill-opacity': 0.8 } },
];

// MapLibre layer ids that are Point-of-Interest clusters — we hide all of them.
const POI_LAYER_PATTERNS = [
  'poi', 'transit', 'airport', 'parking', 'place-label',
  'country-label', 'state-label', 'settlement-label',
  'settlement-subdivision-label', 'road-label', 'natural-point-label',
  'waterway-label', 'water-line-label', 'water-point-label',
  'ferry', 'national-park-label',
];

// ─── MapLibre source / layer IDs ────────────────────────────────────────────────
const ROUTE_SOURCE_ID = 'exec-route-source';
const ROUTE_AURA_ID   = 'exec-route-aura';
const ROUTE_CORE_ID   = 'exec-route-core';

// ─── Geometry helpers ─────────────────────────────────────────────────────────
function calcBearing([lng1, lat1], [lng2, lat2]) {
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const lat1R = (lat1 * Math.PI) / 180;
  const lat2R = (lat2 * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2R);
  const x =
    Math.cos(lat1R) * Math.sin(lat2R) -
    Math.sin(lat1R) * Math.cos(lat2R) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/**
 * calculateBearing — heading from `start` → `end` in RADIANS, normalized to
 * [0, 2π].  Ready for direct assignment to Three.js `model.rotation.y`.
 *
 * Uses the standard spherical-trigonometry forward-azimuth formula:
 *   X = cos(lat2) · sin(ΔLng)
 *   Y = cos(lat1)·sin(lat2) − sin(lat1)·cos(lat2)·cos(ΔLng)
 *   bearing = atan2(X, Y)  ← note argument order: X first, Y second
 *
 * @param {[number, number]} start  [longitude, latitude]
 * @param {[number, number]} end    [longitude, latitude]
 * @returns {number} bearing in radians, 0 = north, increases clockwise
 */
function calculateBearing([lng1, lat1], [lng2, lat2]) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLng  = toRad(lng2 - lng1);
  const lat1R = toRad(lat1);
  const lat2R = toRad(lat2);
  const X = Math.cos(lat2R) * Math.sin(dLng);
  const Y =
    Math.cos(lat1R) * Math.sin(lat2R) -
    Math.sin(lat1R) * Math.cos(lat2R) * Math.cos(dLng);
  // Normalize to [0, 2π] so the value is always a valid positive rotation
  return ((Math.atan2(X, Y) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
}

function lerp(a, b, t) { return a + (b - a) * t; }
function lerpCoord([lng1, lat1], [lng2, lat2], t) {
  return [lerp(lng1, lng2, t), lerp(lat1, lat2, t)];
}

/**
 * calcMercatorBearing — heading from `currentCoord` → `nextCoord` using
 * Mercator-projected coordinates.  Returns raw radians from Math.atan2(dy, dx).
 * The +π/2 alignment offset is applied in the transformation matrix.
 */
function calcMercatorBearing(currentCoord, nextCoord) {
  const cur = maplibregl.MercatorCoordinate.fromLngLat(currentCoord);
  const nxt = maplibregl.MercatorCoordinate.fromLngLat(nextCoord);
  const dx = nxt.x - cur.x;
  const dy = nxt.y - cur.y;
  return Math.atan2(dy, dx);
}

// ─── Three.js Custom Layer Factory ───────────────────────────────────────────
//
//  Returns a MapLibre CustomLayerInterface object that:
//    1. Initialises a Three.js Scene/Camera/WebGLRenderer sharing the map's WebGL
//       context (no second canvas, no extra GPU memory).
//    2. Loads the executive sedan GLB from the public folder.
//    3. On every render tick, reads the vehicle's live [lng, lat] from
//       `coordsRef.current` and `bearingRef.current`, converts to Mercator space,
//       and builds the Three.js model matrix that MapLibre's projection matrix
//       then transforms to clip space — keeping the model perfectly geo-anchored.
//
//  The layer exposes `setCoords(lngLat)` and `setBearing(deg)` methods that the
//  rAF animation loop calls without touching React state (no re-renders).
// ─────────────────────────────────────────────────────────────────────────────
function createVehicleLayer(initialCoords) {
  // ── Scale directives ─────────────────────────────────────────────────────
  // Confirm State: large, static, premium display
  // Active State:  smaller, route-aligned tracker
  const SCALE_CONFIRM = 120;
  const SCALE_ACTIVE  = 50;

  // Internal mutable state — updated each animation frame from outside
  const state = {
    coords:     [...initialCoords],
    bearingRad: 0,
    scaleMode:  'confirm',   // 'confirm' | 'active'
  };

  // Three.js objects — populated in onAdd
  let threeScene    = null;
  let threeCamera   = null;
  let threeRenderer = null;
  let vehicleModel  = null;
  let mapRef_       = null;

  // normFactor_ normalises raw model units → metres (set once after GLB loads)
  let normFactor_ = 1;

  const layer = {
    id:            '3d-car-layer',
    type:          'custom',
    renderingMode: '3d',

    // ── Called once when the layer is added to the map ────────────────────
    onAdd(map, gl) {
      mapRef_ = map;

      // ── Scene ──────────────────────────────────────────────────────────
      threeScene  = new THREE.Scene();
      threeCamera = new THREE.Camera();

      // ── Lights ─────────────────────────────────────────────────────────
      // Soft ambient fill — keeps shadows from going pitch black on dark map
      const ambient = new THREE.AmbientLight(0xffffff, 0.55);
      threeScene.add(ambient);

      // Primary directional light — top-left, slightly warm, for premium metallic sheen
      const sun = new THREE.DirectionalLight(0xf0e8e0, 1.4);
      sun.position.set(0.6, 1.2, 1.0).normalize();
      threeScene.add(sun);

      // Accent rim light from below-right — simulates road surface bounce
      const rim = new THREE.DirectionalLight(0xc0d0ff, 0.35);
      rim.position.set(-0.5, -0.8, 0.3).normalize();
      threeScene.add(rim);

      // ── Renderer — share the map's existing WebGL context ──────────────
      threeRenderer = new THREE.WebGLRenderer({
        canvas:               gl.canvas,
        context:              gl,
        antialias:            true,
        alpha:                true,
        preserveDrawingBuffer: true,
      });
      threeRenderer.autoClear          = false;
      threeRenderer.outputColorSpace   = THREE.SRGBColorSpace;
      threeRenderer.shadowMap.enabled  = true;
      threeRenderer.shadowMap.type     = THREE.PCFSoftShadowMap;

      // ── Load GLB ──────────────────────────────────────────────────────
      const loader = new GLTFLoader();
      loader.load(
        MODEL_URL,
        (gltf) => {
          vehicleModel = gltf.scene;

          // ── Action 3: Log native bounding box so we can diagnose scale ──
          const box     = new THREE.Box3().setFromObject(vehicleModel);
          const rawSize = new THREE.Vector3();
          box.getSize(rawSize);
          const rawCenter = new THREE.Vector3();
          box.getCenter(rawCenter);
          console.log(
            '[3d-car-layer] GLB native size (before normalisation):',
            `x=${rawSize.x.toFixed(4)}, y=${rawSize.y.toFixed(4)}, z=${rawSize.z.toFixed(4)}`,
            `| center offset: x=${rawCenter.x.toFixed(4)}, y=${rawCenter.y.toFixed(4)}, z=${rawCenter.z.toFixed(4)}`,
          );

          // ── Action 2: Center geometry so pivot sits at (0,0,0) ──────────
          // Without this, a mis-placed origin in the GLB would cause the car
          // to render miles away from the GPS coordinate MapLibre targets.
          vehicleModel.position.sub(rawCenter);
          // Wrap in a container so the offset is baked and render() can
          // freely reposition the outer group at the Mercator coordinate.
          const container = new THREE.Group();
          container.add(vehicleModel);
          vehicleModel = container;

          // ── Normalise so 1 unit ≈ 1 metre ──────────────────────────────
          const carLengthM = 4.5;
          const maxDim     = Math.max(rawSize.x, rawSize.y, rawSize.z);
          normFactor_      = carLengthM / (maxDim || 1);

          // Cast + receive shadows for all meshes
          vehicleModel.traverse((child) => {
            if (child.isMesh) {
              child.castShadow    = true;
              child.receiveShadow = true;
            }
          });

          // Disable auto matrix computation — we override via projection matrix
          vehicleModel.matrixAutoUpdate = false;

          threeScene.add(vehicleModel);
          map.triggerRepaint();
        },
        undefined,
        (err) => console.warn('[3d-car-layer] GLB load error:', err),
      );
    },

    // ── Called every MapLibre render frame ────────────────────────────────
    render(gl, matrix) {
      if (!vehicleModel || !mapRef_) return;

      const [lng, lat] = state.coords;
      const mc = maplibregl.MercatorCoordinate.fromLngLat({ lng, lat }, 0);
      const meterScale = mc.meterInMercatorCoordinateUnits();
      const staticScale = state.scaleMode === 'active' ? SCALE_ACTIVE : SCALE_CONFIRM;
      const s = normFactor_ * staticScale * meterScale;

      // Build rotation matrices per transformation matrix formula:
      // L = Translation(mc) × Scale(s, -s, s) × Rotation_x(π/2) × Rotation_z(bearing + π/2)
      const rotationX = new THREE.Matrix4().makeRotationAxis(
        new THREE.Vector3(1, 0, 0), Math.PI / 2,
      );
      const rotationY = new THREE.Matrix4().makeRotationAxis(
        new THREE.Vector3(0, 1, 0), 
        -state.bearingRad + Math.PI,
      );
      

      // Extract MapLibre's projection matrix safely (v4 compat)
      const m = new THREE.Matrix4().fromArray(
        (matrix instanceof Float32Array || matrix instanceof Float64Array || Array.isArray(matrix))
          ? matrix
          : (matrix.modelViewProjectionMatrix || matrix.defaultProjectionData.mainMatrix),
      );

      // L = Translation(mc.x, mc.y, mc.z) × Scale(s, -s, s) × Rotation_x(π/2) × Rotation_z(bearing + π/2)
      const l = new THREE.Matrix4()
        .makeTranslation(mc.x, mc.y, mc.z)
        .scale(new THREE.Vector3(s, -s, s))
        .multiply(rotationX)
        .multiply(rotationY);

      threeCamera.projectionMatrix = m.multiply(l);

      threeRenderer.resetState();
      threeRenderer.render(threeScene, threeCamera);
      mapRef_.triggerRepaint();
    },

    // ── Cleanup ──────────────────────────────────────────────────────────
    onRemove() {
      if (threeScene) {
        threeScene.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => m.dispose());
          }
        });
      }
      // Do NOT call threeRenderer.dispose() — it would destroy the shared map context.
      threeScene    = null;
      threeCamera   = null;
      threeRenderer = null;
      vehicleModel  = null;
      mapRef_       = null;
    },

    // ── External API called from rAF loop ─────────────────────────────────
    setCoords(lngLat)    { state.coords     = lngLat; },
    setBearing(rad)      { state.bearingRad = rad; },
    setScaleMode(mode)   { state.scaleMode  = mode; },
  };

  return layer;
}

// ─── Discovery phase 3D layer: multiple idle driver cars ──────────────────────
//  Loads the GLB once; uses SkeletonUtils.clone() to produce a fully
//  independent Three.js Object3D for every entry in `drivers`, then
//  geo-anchors each clone to its driver.location in every render frame.
// ─────────────────────────────────────────────────────────────────────────────
function createIdleDriversLayer(drivers) {
  let threeScene    = null;
  let threeCamera   = null;
  let threeRenderer = null;
  const carMeshes   = {};   // driverId → THREE.Object3D clone
  let mapRef_       = null;
  let isLoaded      = false;
  let normFactor_   = 1;    // metres-per-model-unit (set after GLB loads)

  const layer = {
    id:            '3d-idle-drivers-layer',
    type:          'custom',
    renderingMode: '3d',

    onAdd(map, gl) {
      mapRef_     = map;
      threeScene  = new THREE.Scene();
      threeCamera = new THREE.Camera();

      // Strong ambient so base textures are visible on the dark map
      const ambient = new THREE.AmbientLight(0xffffff, 2.5);
      threeScene.add(ambient);

      // Hard overhead directional light — harsh highlights on car roofs
      const overhead = new THREE.DirectionalLight(0xffffff, 3.0);
      overhead.position.set(0, 100, 0);
      threeScene.add(overhead);

      // Share the map's existing WebGL context — no second canvas
      // Use map.getCanvas() (not gl.canvas) to guarantee the correct HTMLCanvasElement
      threeRenderer = new THREE.WebGLRenderer({
        canvas:   mapRef_.getCanvas(),
        context:  gl,
        antialias: true,
      });
      threeRenderer.autoClear        = false;   // CRITICAL: do not wipe MapLibre's draw
      threeRenderer.outputColorSpace = THREE.SRGBColorSpace;

      // Load the GLB once, then clone it for each driver
      const loader = new GLTFLoader();
      loader.load(
        MODEL_URL,
        (gltf) => {
          // ── Log native size for diagnostics ──────────────────────────
          const box     = new THREE.Box3().setFromObject(gltf.scene);
          const rawSize = new THREE.Vector3();
          box.getSize(rawSize);
          const rawCenter = new THREE.Vector3();
          box.getCenter(rawCenter);
          console.log(
            '[3d-idle-drivers-layer] GLB native size:',
            `x=${rawSize.x.toFixed(4)}, y=${rawSize.y.toFixed(4)}, z=${rawSize.z.toFixed(4)}`,
            `| center offset: x=${rawCenter.x.toFixed(4)}, y=${rawCenter.y.toFixed(4)}, z=${rawCenter.z.toFixed(4)}`,
          );

          // ── Center the source model before cloning ───────────────────
          gltf.scene.position.sub(rawCenter);

          // ── Normalise so 1 unit ≈ 1 metre ──────────────────────────
          const carLengthM = 4.5;
          // Override in case the GLB's bounding box is artificially inflated by invisible helpers
          const MANUAL_SCALE_BOOST = 80;
          const maxDim     = Math.max(rawSize.x, rawSize.y, rawSize.z);
          normFactor_      = (carLengthM / (maxDim || 1)) * MANUAL_SCALE_BOOST;

          drivers.forEach((driver, i) => {
            // Independent scene-graph clone per driver (preserves materials)
            const clone = SkeletonUtils.clone(gltf.scene);

            // Reset transform — render() handles positioning via matrix
            clone.position.set(0, 0, 0);
            clone.rotation.set(0, 0, 0);
            clone.scale.set(1, 1, 1);

            clone.traverse((child) => {
              if (child.isMesh) {
                child.castShadow    = true;
                child.receiveShadow = true;
              }
            });

            // Store bearing index for per-frame matrix rotation
            carMeshes[driver.id] = { mesh: clone, bearingRad: (i * Math.PI) / 2 };
            threeScene.add(clone);
          });

          isLoaded = true;
          map.triggerRepaint();
        },
        undefined,
        (err) => console.warn('[3d-idle-drivers-layer] GLB load error:', err),
      );
    },

    render(gl, matrix) {
      if (!isLoaded || !mapRef_) return;

      // Extract MapLibre's view-projection matrix (v4 compat)
      const projArray =
        (matrix instanceof Float32Array || matrix instanceof Float64Array || Array.isArray(matrix))
          ? matrix
          : (matrix.modelViewProjectionMatrix || matrix.defaultProjectionData.mainMatrix);

      // Build rotation matrices (shared across all clones)
      const rotationX = new THREE.Matrix4().makeRotationAxis(
        new THREE.Vector3(1, 0, 0), Math.PI / 2,
      );

      // Each driver gets its own model → Mercator transform baked into the camera matrix.
      // Because all clones share one scene, toggle visibility so only the
      // current driver's mesh renders per pass.
      const allIds = Object.keys(carMeshes);

      drivers.forEach((driver) => {
        const entry = carMeshes[driver.id];
        if (!entry) return;

        // Show only this driver's mesh
        allIds.forEach((id) => { if (carMeshes[id]) carMeshes[id].mesh.visible = (id === String(driver.id)); });

        const [lng, lat] = driver.location;
        const mc         = maplibregl.MercatorCoordinate.fromLngLat({ lng, lat }, 0);
        const meterScale = mc.meterInMercatorCoordinateUnits();
        const finalScale = normFactor_ * meterScale;

        // Reset mesh transforms — projection matrix handles everything
        entry.mesh.position.set(0, 0, 0);
        entry.mesh.rotation.set(0, 0, 0);
        entry.mesh.scale.set(1, 1, 1);

        const rotationY = new THREE.Matrix4().makeRotationAxis(
          new THREE.Vector3(0, 1, 0), entry.bearingRad,
        );

        const m = new THREE.Matrix4().fromArray(projArray);
        const l = new THREE.Matrix4()
          .makeTranslation(mc.x, mc.y, mc.z)
          .scale(new THREE.Vector3(finalScale, -finalScale, finalScale))
          .multiply(rotationX)
          .multiply(rotationY);

        threeCamera.projectionMatrix = m.multiply(l);

        threeRenderer.resetState();
        threeRenderer.render(threeScene, threeCamera);
      });

      // Restore visibility for all meshes
      allIds.forEach((id) => { if (carMeshes[id]) carMeshes[id].mesh.visible = true; });
    },

    onRemove() {
      if (threeScene) {
        threeScene.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => m.dispose());
          }
        });
      }
      // Do NOT call threeRenderer.dispose() — it would destroy the shared map context.
      threeScene    = null;
      threeCamera   = null;
      threeRenderer = null;
      mapRef_       = null;
      isLoaded      = false;
    },
  };

  return layer;
}

// ─── Active phase marker: premium SVG executive sedan (top-down) ──────────────
//  Kept as lightweight fallback if GLB hasn't loaded yet (the Three custom
//  layer renders on top of this; once the model is visible it visually
//  supersedes the SVG).  We still use it for the halo glow effect.
// ─────────────────────────────────────────────────────────────────────────────

// ═══════════════════════════════════════════════════════════════════════════════
//  ExecutiveMap — phase-aware, animated executive map canvas
//
//  Props:
//    phase         'home' | 'discovery' | 'estimation' | 'matching' | 'active'
//    activeDriver  { id, name, vehicle, plate, eta } — present during 'active'
//
//  3D vehicle architecture:
//    • A MapLibre CustomLayerInterface (`createVehicleLayer`) hosts a Three.js
//      scene that shares the map's existing WebGL context — no second canvas.
//    • The rAF loop updates only the layer's internal state objects (no React
//      state), so no re-renders are triggered during animation.
//    • The SVG DOM marker is rendered at the vehicle position to provide the
//      halo glow effect; it is visually superseded by the GLB once loaded.
// ═══════════════════════════════════════════════════════════════════════════════
export default function ExecutiveMap({ phase = 'discovery', onVehicleMove }) {
  const mapContainerRef    = useRef(null);
  const mapRef             = useRef(null);
  const idleLayerRef       = useRef(null);       // createIdleDriversLayer() instance
  const vehicleMarkerRef   = useRef(null);       // { marker, rotatorEl } — SVG halo
  const vehicleLayerRef    = useRef(null);       // createVehicleLayer() instance
  const animFrameRef       = useRef(null);
  const animateVehicleRef  = useRef(null);       // stable ref for rAF self-recursion
  const routeIndexRef      = useRef(0);
  const interpRef          = useRef(0);
  const lastTsRef          = useRef(null);
  const prevPhaseRef       = useRef(null);
  const lastMoveTsRef      = useRef(0);          // throttle onVehicleMove callback
  const onVehicleMoveRef   = useRef(onVehicleMove);

  // Keep callback ref in sync with latest prop
  useEffect(() => { onVehicleMoveRef.current = onVehicleMove; }, [onVehicleMove]);

  // ── One-time map init ─────────────────────────────────────────────────────
  useEffect(() => {
    if (mapRef.current) return;

    const map = new maplibregl.Map({
      container:          mapContainerRef.current,
      style:              'https://tiles.stadiamaps.com/styles/alidade_smooth_dark.json',
      center:             NYC_CENTER,
      zoom:               13.5,
      pitch:              28,
      bearing:            -8,
      antialias:          true,
      attributionControl: false,
      logoPosition:       'bottom-left',
    });

    mapRef.current = map;

    map.on('load', () => {
      const layerIds = map.getStyle().layers.map((l) => l.id);

      // Hide POI / label layers
      layerIds.forEach((id) => {
        const lower = id.toLowerCase();
        if (POI_LAYER_PATTERNS.some((pat) => lower.includes(pat))) {
          try { map.setLayoutProperty(id, 'visibility', 'none'); } catch { /* intentional — layer may not exist */ }
        }
      });

      // Apply executive palette overrides
      EXEC_STYLE_OVERRIDES.forEach(({ layer, paint }) => {
        if (!layerIds.includes(layer)) return;
        Object.entries(paint).forEach(([prop, value]) => {
          try { map.setPaintProperty(layer, prop, value); } catch { /* intentional — layer may not exist */ }
        });
      });

      // Add idle 3D driver models — one cloned GLB per NEARBY_DRIVERS entry
      const idleLayer = createIdleDriversLayer(NEARBY_DRIVERS);
      idleLayerRef.current = idleLayer;
      map.addLayer(idleLayer);

      // Register the route GeoJSON source (empty until active phase)
      map.addSource(ROUTE_SOURCE_ID, {
        type: 'geojson',
        data: { type: 'Feature', geometry: { type: 'LineString', coordinates: [] } },
      });

      // ── Aura glow layer: thick, blurred, champagne platinum ──────────────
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

      // ── Core laser line: razor-thin pure white ────────────────────────────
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
    });

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      idleLayerRef.current = null;

      if (vehicleMarkerRef.current) {
        vehicleMarkerRef.current.marker.remove();
        vehicleMarkerRef.current = null;
      }
      // The Three.js custom layer's onRemove handles GPU cleanup
      vehicleLayerRef.current = null;

      map.remove();
      mapRef.current = null;
    };
  }, []);

  // ── rAF animation loop — drives both SVG halo marker and Three.js layer ────
  const animateVehicle = useCallback((timestamp) => {
    const map = mapRef.current;
    if (!map) return;

    const dt = lastTsRef.current
      ? Math.min((timestamp - lastTsRef.current) / 1000, 0.1)
      : 0;
    lastTsRef.current = timestamp;

    // Advance along the route (SPEED: segments per second)
    const SPEED = 0.18;
    interpRef.current += dt * SPEED;

    if (interpRef.current >= 1) {
      interpRef.current -= 1;
      routeIndexRef.current += 1;
    }

    const idx  = routeIndexRef.current;
    const from = MOCK_ROUTE_COORDS[idx];
    const to   = MOCK_ROUTE_COORDS[idx + 1];

    // Loop back to start when route is exhausted
    if (!from || !to) {
      routeIndexRef.current = 0;
      interpRef.current     = 0;
      animFrameRef.current  = requestAnimationFrame(animateVehicleRef.current);
      return;
    }

    const currentPos = lerpCoord(from, to, interpRef.current);
    const bearing    = calcBearing(from, to);         // degrees → SVG rotation & camera
    const bearingRad = bearing * (Math.PI / 180); // radians → Three.js Z-axis rotation

    // ── Throttled coordinate callback (once per second) ──────────────────
    if (onVehicleMoveRef.current && timestamp - lastMoveTsRef.current > 1000) {
      lastMoveTsRef.current = timestamp;
      onVehicleMoveRef.current({ current: currentPos, next: to });
    }

    // ── Update Three.js custom layer (geo-anchored 3D model) ─────────────
    const layer = vehicleLayerRef.current;
    if (layer) {
      layer.setCoords(currentPos);
      layer.setBearing(bearingRad);
    }

    // ── Trim route display — show only remaining path ahead ───────────────
    const remainingCoords = [currentPos, ...MOCK_ROUTE_COORDS.slice(idx + 1)];
    map.getSource(ROUTE_SOURCE_ID)?.setData({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: remainingCoords },
    });

    // ── Cinematic camera follow ───────────────────────────────────────────
    map.jumpTo({
      center:  currentPos,
      bearing: bearing,
      pitch:   55,
      zoom:    15.5,
    });

    animFrameRef.current = requestAnimationFrame(animateVehicleRef.current);
  }, []);

  // Keep animateVehicleRef current so the recursive rAF call always resolves
  // to the latest closure without needing a direct self-reference (avoids TDZ).
  useEffect(() => {
    animateVehicleRef.current = animateVehicle;
  }, [animateVehicle]);

  // ── Dispose idle-drivers-layer and its Three.js scene/assets ────────────
  const disposeIdleLayer = useCallback(() => {
    const map = mapRef.current;
    if (map?.getLayer('3d-idle-drivers-layer')) {
      try { map.removeLayer('3d-idle-drivers-layer'); } catch { /* intentional */ }
    }
    idleLayerRef.current = null;
  }, []);

  // ── Show static confirm-state vehicle at route start ────────────────────
  const showConfirmVehicle = useCallback(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;

    disposeIdleLayer();

    const startCoord = MOCK_ROUTE_COORDS[0];

    // Paint the full route as a Glowing Thread
    map.getSource(ROUTE_SOURCE_ID)?.setData({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: MOCK_ROUTE_COORDS },
    });

    // Add the 3D vehicle layer in confirm scale if not present
    if (!map.getLayer('3d-car-layer')) {
      const layer = createVehicleLayer(startCoord);
      vehicleLayerRef.current = layer;
      map.addLayer(layer);
    }

    // Set initial bearing toward next route point
    // Set initial bearing toward next route point
    if (vehicleLayerRef.current) {
      const bearingDeg = calcBearing(MOCK_ROUTE_COORDS[0], MOCK_ROUTE_COORDS[1]);
      vehicleLayerRef.current.setCoords(startCoord);
      // Convert degrees to radians here, matching the rAF loop behavior
      vehicleLayerRef.current.setBearing(bearingDeg * (Math.PI / 180)); 
    }

    // Camera ease to route start
    map.easeTo({
      center:   startCoord,
      zoom:     15.5,
      pitch:    55,
      bearing:  calcBearing(MOCK_ROUTE_COORDS[0], MOCK_ROUTE_COORDS[1]),
      duration: 1400,
      easing:   (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
    });
  }, [disposeIdleLayer]);

  // ── Activate active-ride rendering ───────────────────────────────────────
  const startActiveRide = useCallback(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;

    // Dispose idle layer if still present
    disposeIdleLayer();

    // Paint the full route
    map.getSource(ROUTE_SOURCE_ID)?.setData({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: MOCK_ROUTE_COORDS },
    });

    const startCoord = MOCK_ROUTE_COORDS[0];

    // ── Ensure Three.js vehicle layer exists ──────────────────────────────
    if (!map.getLayer('3d-car-layer')) {
      const layer = createVehicleLayer(startCoord);
      vehicleLayerRef.current = layer;
      map.addLayer(layer);
    }

    // ── Transition to active (smaller) scale ──────────────────────────────
    if (vehicleLayerRef.current) {
      vehicleLayerRef.current.setScaleMode('active');
    }

    // Cinematic camera swoop to the route start
    map.easeTo({
      center:   startCoord,
      zoom:     15.5,
      pitch:    55,
      bearing:  calcBearing(MOCK_ROUTE_COORDS[0], MOCK_ROUTE_COORDS[1]),
      duration: 1800,
      easing:   (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
    });

    // Reset animation state and kick off the drive loop
    routeIndexRef.current = 0;
    interpRef.current     = 0;
    lastTsRef.current     = null;
    animFrameRef.current  = requestAnimationFrame(animateVehicle);
  }, [animateVehicle, disposeIdleLayer]);

  // ── Phase transitions ─────────────────────────────────────────────────────
  useEffect(() => {
    const map  = mapRef.current;
    const prev = prevPhaseRef.current;
    prevPhaseRef.current = phase;

    // ── matching → show static confirm-state 3D vehicle ──────────────────
    if (phase === 'matching' && prev !== 'matching') {
      if (map && map.isStyleLoaded()) {
        showConfirmVehicle();
      } else if (map) {
        map.once('load', showConfirmVehicle);
      }
      return;
    }

    // ── active → transition to smaller route-aligned tracker ─────────────
    if (phase === 'active' && prev !== 'active') {
      if (map && map.isStyleLoaded()) {
        startActiveRide();
      } else if (map) {
        map.once('load', startActiveRide);
      }
      return;
    }

    // ── leaving active → cleanup animation & layers ──────────────────────
    if (phase !== 'active' && prev === 'active') {
      cancelAnimationFrame(animFrameRef.current);

      // Remove SVG halo marker
      if (vehicleMarkerRef.current) {
        vehicleMarkerRef.current.marker.remove();
        vehicleMarkerRef.current = null;
      }

      // Remove Three.js custom layer (triggers onRemove → GPU cleanup)
      if (vehicleLayerRef.current) {
        try { map?.removeLayer('3d-car-layer'); } catch { /* intentional */ }
        vehicleLayerRef.current = null;
      }

      // Clear route line
      if (map?.isStyleLoaded()) {
        map.getSource(ROUTE_SOURCE_ID)?.setData({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: [] },
        });
      }
    }

    // ── leaving matching (non-active) → cleanup confirm vehicle ─────────
    if (phase !== 'matching' && phase !== 'active' && prev === 'matching') {
      if (vehicleLayerRef.current) {
        try { map?.removeLayer('3d-car-layer'); } catch { /* intentional */ }
        vehicleLayerRef.current = null;
      }
      if (map?.isStyleLoaded()) {
        map.getSource(ROUTE_SOURCE_ID)?.setData({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: [] },
        });
      }
    }

    // ── discovery → restore idle driver models ───────────────────────────
    if (phase === 'discovery' && prev !== 'discovery' && map?.isStyleLoaded()) {
      if (!idleLayerRef.current && !map.getLayer('3d-idle-drivers-layer')) {
        const idleLayer = createIdleDriversLayer(NEARBY_DRIVERS);
        idleLayerRef.current = idleLayer;
        map.addLayer(idleLayer);
      }
      map.easeTo({ center: NYC_CENTER, zoom: 13.5, pitch: 28, bearing: -8, duration: 1200 });
    }
  }, [phase, startActiveRide, showConfirmVehicle]);

  return (
    <div
      ref={mapContainerRef}
      style={{ position: 'absolute', inset: 0, zIndex: 0 }}
    />
  );
}
