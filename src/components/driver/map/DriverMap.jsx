import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

const STYLE_URL =
  'https://tiles.stadiamaps.com/styles/alidade_smooth_dark.json';

const DEFAULT_CENTER = [77.209, 28.6139]; // New Delhi
const DEFAULT_ZOOM = 13;
const DEFAULT_PITCH = 45;

// POI / clutter layers to hide — keeps road & place names visible
const POI_LAYER_PATTERNS = [
  'poi', 'transit', 'airport', 'parking',
  'natural-point-label', 'waterway-label',
  'water-line-label', 'water-point-label',
  'ferry', 'national-park-label',
];

// Executive dark palette overrides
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

export default function DriverMap() {
  const mapContainer = useRef(null);
  const map = useRef(null);

  useEffect(() => {
    if (map.current) return; // Prevent double-init in React 18 Strict Mode

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: STYLE_URL,
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      pitch: DEFAULT_PITCH,
      attributionControl: false,
    });

    // Strip default UI controls (zoom, compass, etc.)
    map.current.getContainer().classList.add('driver-map--no-ui');

    map.current.on('load', () => {
      const layerIds = map.current.getStyle().layers.map((l) => l.id);

      // Hide POI / clutter layers
      layerIds.forEach((id) => {
        const lower = id.toLowerCase();
        if (POI_LAYER_PATTERNS.some((pat) => lower.includes(pat))) {
          try { map.current.setLayoutProperty(id, 'visibility', 'none'); } catch { /* layer may not exist */ }
        }
      });

      // Apply executive palette overrides
      EXEC_STYLE_OVERRIDES.forEach(({ layer, paint }) => {
        if (!layerIds.includes(layer)) return;
        Object.entries(paint).forEach(([prop, value]) => {
          try { map.current.setPaintProperty(layer, prop, value); } catch { /* layer may not exist */ }
        });
      });
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, []);

  return (
    <div
      ref={mapContainer}
      className="absolute inset-0 w-full h-full bg-[#0A0A0A]"
    />
  );
}
