/** Demo map without an API key: MapLibre with Esri satellite and OpenStreetMap tiles (AD-4). */
import type { FeatureCollection } from 'geojson';
import { Map as MapLibreMap, NavigationControl, ScaleControl, setWorkerUrl } from 'maplibre-gl';
import type {
  FilterSpecification,
  GeoJSONSource,
  MapMouseEvent,
  StyleSpecification,
} from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  DASH_PATTERN,
  type BaseMap,
  type CreateMapAdapter,
  type EditSession,
  type MapAdapter,
  type PolygonLayer,
} from '../adapter';
import { LAYER_ORDER, type MapLayerId } from '../layers/order';
import { startEditSession } from './editSession';

// Vite must bundle the worker; MapLibre cannot find the file by itself in a production build.
setWorkerUrl(workerUrl);

const FIT_PADDING_PX = 48;
/** Seen when the base map is off or its tiles do not load. */
const PLAIN_BACKGROUND = '#44403c';

const BASE_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    satellite: {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 17,
      attribution: 'Imagini: Esri, Maxar, Earthstar Geographics',
    },
    street: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© OpenStreetMap',
    },
  },
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': PLAIN_BACKGROUND } },
    { id: 'satellite', type: 'raster', source: 'satellite' },
    { id: 'street', type: 'raster', source: 'street' },
  ],
};

const fillId = (id: MapLayerId): string => `${id}-fill`;
const lineId = (id: MapLayerId): string => `${id}-line`;
const highlightId = (id: MapLayerId): string => `${id}-highlight`;

/** Matches one feature, or nothing: no feature has an empty id. */
const selectionFilter = (featureId: string | null): FilterSpecification => [
  '==',
  ['get', 'id'],
  featureId ?? '',
];

function toFeatureCollection(layer: PolygonLayer): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: layer.features.map(({ id, geometry, style }) => ({
      type: 'Feature',
      geometry,
      properties: { id, ...style },
    })),
  };
}

/** The style layer to insert below, so that LAYER_ORDER holds. */
function nextLayerAbove(map: MapLibreMap, id: MapLayerId): string | undefined {
  return LAYER_ORDER.slice(LAYER_ORDER.indexOf(id) + 1)
    .map(fillId)
    .find((candidate) => map.getLayer(candidate));
}

function addLayer(map: MapLibreMap, layer: PolygonLayer): void {
  const before = nextLayerAbove(map, layer.id);
  map.addSource(layer.id, { type: 'geojson', data: toFeatureCollection(layer) });
  map.addLayer(
    {
      id: fillId(layer.id),
      type: 'fill',
      source: layer.id,
      paint: { 'fill-color': ['get', 'fill'], 'fill-opacity': ['get', 'fillOpacity'] },
    },
    before,
  );
  map.addLayer(
    {
      id: lineId(layer.id),
      type: 'line',
      source: layer.id,
      paint: {
        'line-color': ['get', 'stroke'],
        'line-width': ['get', 'strokeWidth'],
        ...(layer.dashed ? { 'line-dasharray': DASH_PATTERN } : {}),
      },
    },
    before,
  );
  if (!layer.highlight) return;
  map.addLayer(
    {
      id: highlightId(layer.id),
      type: 'line',
      source: layer.id,
      filter: selectionFilter(null),
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': layer.highlight.stroke,
        'line-width': layer.highlight.strokeWidth,
      },
    },
    before,
  );
}

function showBaseMap(map: MapLibreMap, baseMap: BaseMap): void {
  for (const id of ['satellite', 'street'] as const) {
    map.setLayoutProperty(id, 'visibility', id === baseMap ? 'visible' : 'none');
  }
}

export const createFallbackAdapter: CreateMapAdapter = async (options) => {
  const map = new MapLibreMap({
    container: options.container,
    style: BASE_STYLE,
    center: [options.centre[0] ?? 0, options.centre[1] ?? 0],
    zoom: options.zoom,
    // The map stays north-up, like the cadastral plans users know.
    dragRotate: false,
    pitchWithRotate: false,
  });
  map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
  map.addControl(new ScaleControl(), 'bottom-left');

  // "style.load" rather than "load": parcels must draw even when the tile servers are down.
  await new Promise<void>((resolve) => {
    map.once('style.load', () => {
      resolve();
    });
  });
  showBaseMap(map, options.baseMap);

  const layers = new Map<MapLayerId, PolygonLayer>();
  let openSession: EditSession | null = null;

  const adapter: MapAdapter = {
    setLayer: (layer) => {
      const source = map.getSource<GeoJSONSource>(layer.id);
      if (source) source.setData(toFeatureCollection(layer));
      else addLayer(map, layer);
      layers.set(layer.id, layer);
      const visibility = layer.visible ? 'visible' : 'none';
      for (const id of [fillId(layer.id), lineId(layer.id), highlightId(layer.id)]) {
        if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', visibility);
      }
    },
    setBaseMap: (baseMap) => {
      showBaseMap(map, baseMap);
    },
    setSelection: (layerId, featureId) => {
      const id = highlightId(layerId);
      if (map.getLayer(id)) map.setFilter(id, selectionFilter(featureId));
    },
    fitBounds: (bounds, maxZoom) => {
      // MapLibre notices a new container size only later, for example when a panel has just opened.
      map.resize();
      map.fitBounds(bounds, {
        padding: FIT_PADDING_PX,
        animate: false,
        // Left out when missing: MapLibre would take `undefined` in place of its own limit.
        ...(maxZoom === undefined ? {} : { maxZoom }),
      });
    },
    onClick: (handler) => {
      const report = ({ point, originalEvent }: MapMouseEvent): void => {
        if (openSession) return;
        // The first click can open a panel and move the map, so the second click of a double-click
        // may hit something else.
        if (originalEvent.detail > 1) return;
        const clickable = [...layers.values()].filter(
          (layer) => layer.visible && layer.interactive,
        );
        // Only what is drawn, topmost first.
        const [top] = map.queryRenderedFeatures(point, {
          layers: clickable.map(({ id }) => fillId(id)),
        });
        // Each layer has a source with its own id.
        const layer = clickable.find(({ id }) => id === top?.source);
        handler(
          top && layer ? { layerId: layer.id, featureId: String(top.properties['id']) } : null,
        );
      };
      map.on('click', report);
      return () => {
        map.off('click', report);
      };
    },
    startEdit: (geometry, callbacks) => {
      openSession?.stop();
      const started = startEditSession(map, geometry, callbacks);
      const session: EditSession = {
        draft: () => started.draft(),
        replace: (replacement) => {
          started.replace(replacement);
        },
        stop: () => {
          if (openSession !== session) return;
          openSession = null;
          started.stop();
        },
      };
      openSession = session;
      return session;
    },
    destroy: () => {
      // React destroys the map before the editor can end its session, and a session cannot remove
      // its handles from a map that is gone.
      openSession?.stop();
      map.remove();
    },
  };
  return adapter;
};
