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
  // Internal mutable state — updated each animation frame from outside
  const state = {
    coords:     [...initialCoords],  // [lng, lat]
    bearingRad: 0,                   // radians, 0 = north, increases clockwise
  };

  // Three.js objects — populated in onAdd
  let threeScene    = null;
  let threeCamera   = null;
  let threeRenderer = null;
  let vehicleModel  = null;
  let mapRef_       = null;

  // Mercator scale factor at the equator: 1 Mercator unit ≡ circumference of
  // the Earth (2π r).  We need to convert metres → Mercator for model scaling.
  const MERCATOR_CIRCUMFERENCE = 2 * Math.PI * 6378137;

  // normFactor_ maps raw model units → metres (set once in onAdd after GLB loads)
  let normFactor_ = 1;

  // ── Model forward-axis offset ────────────────────────────────────────────
  // GLTF models are not always exported with their front bumper facing +Z.
  // Math.PI  → model was exported nose-pointing backward (common in Blender)
  // 0        → model nose already points north at bearingRad = 0
  // ±Math.PI/2 → model was exported sideways
  // Flip this constant if the car drives in reverse or perpendicular to road.
  const MODEL_Y_OFFSET = Math.PI;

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

          // ── Action 1: Normalise so 1 unit ≈ 1 metre ────────────────────
          const carLengthM = 4.5;
          // Override in case the GLB's bounding box is artificially inflated by invisible helpers
          const MANUAL_SCALE_BOOST = 80;
          const maxDim     = Math.max(rawSize.x, rawSize.y, rawSize.z);
          normFactor_      = (carLengthM / (maxDim || 1)) * MANUAL_SCALE_BOOST;

          // Cast + receive shadows for all meshes
          vehicleModel.traverse((child) => {
            if (child.isMesh) {
              child.castShadow    = true;
              child.receiveShadow = true;
            }
          });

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
      const finalScale = normFactor_ * meterScale;

      // Reset model transforms — the projection matrix handles everything
      vehicleModel.position.set(0, 0, 0);
      vehicleModel.rotation.set(0, 0, 0);
      vehicleModel.scale.set(1, 1, 1);

      // Build rotation matrices
      const rotationX = new THREE.Matrix4().makeRotationAxis(
        new THREE.Vector3(1, 0, 0), Math.PI / 2,
      );
      const rotationY = new THREE.Matrix4().makeRotationAxis(
        new THREE.Vector3(0, 1, 0), state.bearingRad + MODEL_Y_OFFSET,
      );

      // Extract MapLibre's projection matrix safely (v4 compat)
      const m = new THREE.Matrix4().fromArray(
        (matrix instanceof Float32Array || matrix instanceof Float64Array || Array.isArray(matrix))
          ? matrix
          : (matrix.modelViewProjectionMatrix || matrix.defaultProjectionData.mainMatrix),
      );

      // Build local model → Mercator transform, then multiply into the view-projection
      const l = new THREE.Matrix4()
        .makeTranslation(mc.x, mc.y, mc.z)
        .scale(new THREE.Vector3(finalScale, -finalScale, finalScale))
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
    setCoords(lngLat) { state.coords     = lngLat; },
    setBearing(rad)   { state.bearingRad = rad; },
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
function createVehicleMarkerElement() {
  const wrapper = document.createElement('div');
  wrapper.className = 'vehicle-marker';

  // Separate rotator so MapLibre positioning doesn't fight bearing transform
  const rotator = document.createElement('div');
  rotator.className = 'vehicle-marker__rotator';
  rotator.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 80" width="44" height="80"
         role="img" aria-label="Executive vehicle" style="overflow:visible;display:block;">
      <defs>
        <radialGradient id="bodyGrad" cx="40%" cy="30%" r="70%">
          <stop offset="0%"   stop-color="#e8e4e0"/>
          <stop offset="35%"  stop-color="#c8c0b8"/>
          <stop offset="70%"  stop-color="#a09890"/>
          <stop offset="100%" stop-color="#706860"/>
        </radialGradient>
        <linearGradient id="winGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%"   stop-color="#1a2030" stop-opacity="0.95"/>
          <stop offset="100%" stop-color="#0a0e18" stop-opacity="0.98"/>
        </linearGradient>
        <radialGradient id="headGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stop-color="#e8f0ff" stop-opacity="0.90"/>
          <stop offset="60%"  stop-color="#c0d4ff" stop-opacity="0.50"/>
          <stop offset="100%" stop-color="#8090c0" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="tailGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stop-color="#ff4020" stop-opacity="0.85"/>
          <stop offset="100%" stop-color="#ff2000" stop-opacity="0"/>
        </radialGradient>
        <filter id="dropShadow" x="-30%" y="-20%" width="160%" height="160%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000" flood-opacity="0.65"/>
        </filter>
      </defs>
      <!-- Shadow blob -->
      <ellipse cx="22" cy="74" rx="14" ry="4" fill="rgba(0,0,0,0.45)"/>
      <!-- Body -->
      <g filter="url(#dropShadow)">
        <path d="M8,18 Q8,6 22,4 Q36,6 36,18 L38,52 Q38,62 22,63 Q6,62 6,52 Z"
              fill="url(#bodyGrad)" stroke="rgba(255,255,255,0.12)" stroke-width="0.6"/>
        <path d="M11,22 Q11,12 22,11 Q33,12 33,22 L34,46 Q34,54 22,55 Q10,54 10,46 Z"
              fill="rgba(220,216,212,0.15)"/>
        <!-- Windshield -->
        <path d="M13,22 Q13,14 22,13 Q31,14 31,22 L30.5,32 Q30,36 22,36.5 Q14,36 13.5,32 Z"
              fill="url(#winGrad)" stroke="rgba(255,255,255,0.10)" stroke-width="0.5"/>
        <!-- Rear window -->
        <path d="M13.5,46 Q14,42 22,41.5 Q30,42 30.5,46 L30,52 Q29,56 22,57 Q15,56 14,52 Z"
              fill="url(#winGrad)" stroke="rgba(255,255,255,0.08)" stroke-width="0.5"/>
        <line x1="8.5"  y1="30" x2="8.5"  y2="50" stroke="rgba(255,255,255,0.08)" stroke-width="0.8"/>
        <line x1="35.5" y1="30" x2="35.5" y2="50" stroke="rgba(255,255,255,0.08)" stroke-width="0.8"/>
        <line x1="14"   y1="22" x2="30"   y2="22" stroke="rgba(255,255,255,0.22)" stroke-width="0.7" stroke-linecap="round"/>
      </g>
      <!-- LED headlights -->
      <ellipse cx="14" cy="9"  rx="5"   ry="2.5" fill="url(#headGlow)"/>
      <ellipse cx="30" cy="9"  rx="5"   ry="2.5" fill="url(#headGlow)"/>
      <path d="M10,8 Q14,7 18,8"  stroke="#d0e0ff" stroke-width="1.2" fill="none" stroke-linecap="round" opacity="0.8"/>
      <path d="M26,8 Q30,7 34,8"  stroke="#d0e0ff" stroke-width="1.2" fill="none" stroke-linecap="round" opacity="0.8"/>
      <!-- Taillights -->
      <ellipse cx="12" cy="66" rx="4.5" ry="2"   fill="url(#tailGlow)"/>
      <ellipse cx="32" cy="66" rx="4.5" ry="2"   fill="url(#tailGlow)"/>
      <path d="M9,66  Q12,65.2 15,66" stroke="#ff5030" stroke-width="1.1" fill="none" stroke-linecap="round" opacity="0.75"/>
      <path d="M29,66 Q32,65.2 35,66" stroke="#ff5030" stroke-width="1.1" fill="none" stroke-linecap="round" opacity="0.75"/>
      <!-- Wheels -->
      <rect x="2"    y="16" width="7" height="12" rx="2.5" fill="#1a1a1a" stroke="rgba(255,255,255,0.15)" stroke-width="0.5"/>
      <rect x="3.5"  y="17.5" width="4" height="9"  rx="1.5" fill="#2a2a2a"/>
      <rect x="35"   y="16" width="7" height="12" rx="2.5" fill="#1a1a1a" stroke="rgba(255,255,255,0.15)" stroke-width="0.5"/>
      <rect x="36.5" y="17.5" width="4" height="9"  rx="1.5" fill="#2a2a2a"/>
      <rect x="2"    y="50" width="7" height="12" rx="2.5" fill="#1a1a1a" stroke="rgba(255,255,255,0.15)" stroke-width="0.5"/>
      <rect x="3.5"  y="51.5" width="4" height="9"  rx="1.5" fill="#2a2a2a"/>
      <rect x="35"   y="50" width="7" height="12" rx="2.5" fill="#1a1a1a" stroke="rgba(255,255,255,0.15)" stroke-width="0.5"/>
      <rect x="36.5" y="51.5" width="4" height="9"  rx="1.5" fill="#2a2a2a"/>
    </svg>
  `;

  const halo = document.createElement('div');
  halo.className = 'vehicle-marker__halo';
  wrapper.appendChild(halo);
  wrapper.appendChild(rotator);
  return { wrapper, rotator };
}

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
export default function ExecutiveMap({ phase = 'discovery' }) {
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
    const bearing    = calcBearing(from, to);       // degrees → SVG rotation & MapLibre bearing
    const bearingRad = calculateBearing(from, to);  // radians → Three.js model.rotation.y

    // ── Update Three.js custom layer (geo-anchored 3D model) ─────────────
    const layer = vehicleLayerRef.current;
    if (layer) {
      layer.setCoords(currentPos);
      layer.setBearing(bearingRad);
    }

    // ── Update SVG halo marker ────────────────────────────────────────────
    const vm = vehicleMarkerRef.current;
    if (vm) {
      vm.marker.setLngLat(currentPos);
      vm.rotatorEl.style.transform  = `rotate(${bearing}deg)`;
      vm.rotatorEl.style.transition = 'transform 0.3s linear';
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

  // ── Activate active-ride rendering ───────────────────────────────────────
  const startActiveRide = useCallback(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;

    // Remove idle 3D driver models before starting active ride
    if (mapRef.current?.getLayer('3d-idle-drivers-layer')) {
      try { mapRef.current.removeLayer('3d-idle-drivers-layer'); } catch { /* intentional */ }
    }
    idleLayerRef.current = null;

    // Paint the full route immediately
    map.getSource(ROUTE_SOURCE_ID)?.setData({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: MOCK_ROUTE_COORDS },
    });

    const startCoord = MOCK_ROUTE_COORDS[0];

    // ── Add Three.js custom layer for 3D GLB model ────────────────────────
    if (!map.getLayer('3d-car-layer')) {
      const layer = createVehicleLayer(startCoord);
      vehicleLayerRef.current = layer;
      map.addLayer(layer);
    }

    // ── Add SVG halo DOM marker (rings around the 3D model) ──────────────
    if (!vehicleMarkerRef.current) {
      const { wrapper, rotator } = createVehicleMarkerElement();
      const marker = new maplibregl.Marker({ element: wrapper, anchor: 'center' })
        .setLngLat(startCoord)
        .addTo(map);
      vehicleMarkerRef.current = { marker, rotatorEl: rotator };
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
  }, [animateVehicle]);

  // ── Phase transitions ─────────────────────────────────────────────────────
  useEffect(() => {
    const map  = mapRef.current;
    const prev = prevPhaseRef.current;
    prevPhaseRef.current = phase;

    if (phase === 'active' && prev !== 'active') {
      if (map && map.isStyleLoaded()) {
        startActiveRide();
      } else if (map) {
        map.once('load', startActiveRide);
      }
      return;
    }

    if (phase !== 'active' && prev === 'active') {
      cancelAnimationFrame(animFrameRef.current);

      // Remove SVG halo marker
      if (vehicleMarkerRef.current) {
        vehicleMarkerRef.current.marker.remove();
        vehicleMarkerRef.current = null;
      }

      // Remove Three.js custom layer (triggers onRemove → GPU cleanup)
      if (vehicleLayerRef.current) {
        try { map?.removeLayer('3d-car-layer'); } catch { /* intentional — layer may already be gone */ }
        vehicleLayerRef.current = null;
      }

      if (map?.isStyleLoaded()) {
        map.getSource(ROUTE_SOURCE_ID)?.setData({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: [] },
        });
      }
    }

    if (phase === 'discovery' && prev !== 'discovery' && map?.isStyleLoaded()) {
      if (!idleLayerRef.current && !map.getLayer('3d-idle-drivers-layer')) {
        const idleLayer = createIdleDriversLayer(NEARBY_DRIVERS);
        idleLayerRef.current = idleLayer;
        map.addLayer(idleLayer);
      }
      map.easeTo({ center: NYC_CENTER, zoom: 13.5, pitch: 28, bearing: -8, duration: 1200 });
    }
  }, [phase, startActiveRide]);

  return (
    <div
      ref={mapContainerRef}
      style={{ position: 'absolute', inset: 0, zIndex: 0 }}
    />
  );
}
