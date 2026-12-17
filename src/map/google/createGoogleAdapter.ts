/**
 * Google Maps, used when the build has a key (AD-4). Call `loadGoogleMaps` first. Our layers are
 * overlays, not the Data layer: Terra Draw restyles the Data layer during an edit.
 */
import type { Position } from 'geojson';
import type { AreaGeometry } from '@/domain/types';
import {
  DASH_PATTERN,
  type BaseMap,
  type CreateMapAdapter,
  type EditSession,
  type FeatureClick,
  type MapAdapter,
  type PolygonLayer,
  type PolygonStyle,
} from '../adapter';
import { LAYER_ORDER, type MapLayerId } from '../layers/order';
import { startEditSession } from './editSession';

const FIT_PADDING_PX = 48;
/** The map contract counts zoom levels with 512-pixel tiles, Google with 256-pixel tiles. */
const GOOGLE_ZOOM_OFFSET = 1;
/** Shown when the base map is off, as on the demo map. */
const PLAIN_BACKGROUND = '#44403c';
const PLAIN_MAP_TYPE_ID = 'off';
const TILE_SIZE_PX = 256;
const MAX_GOOGLE_ZOOM = 22;
const EARTH_RADIUS_M = 6378137;
/**
 * The z-index room of one layer: two per feature, its dashed outline on the odd one, and the
 * highlight at the top. Room for about 500,000 features a layer, since imports keep adding
 * parcels. Every layer stays below zero, and so below Terra Draw, which uses 10 to 50.
 */
const LAYER_Z_RANGE = 1_000_000;
const HIGHLIGHT_Z = LAYER_Z_RANGE - 1;

/** "Satelit" is imagery without names; "hybrid" would add them. */
const MAP_TYPE_IDS: Record<BaseMap, string> = {
  satellite: 'satellite',
  street: 'roadmap',
  off: PLAIN_MAP_TYPE_ID,
};

type Overlay = google.maps.Polygon | google.maps.Polyline;

interface DrawnLayer {
  layer: PolygonLayer;
  /** One per polygon part. They take the clicks. */
  polygons: google.maps.Polygon[];
  lines: google.maps.Polyline[];
  highlight: google.maps.Polygon[];
}

const toLatLng = ([lng = 0, lat = 0]: Position): google.maps.LatLngLiteral => ({ lat, lng });

const partsOf = (geometry: AreaGeometry): Position[][][] =>
  geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;

/** Twice the signed area: only its sign matters. */
function signedArea(ring: Position[]): number {
  return ring.reduce((sum, [x1 = 0, y1 = 0], index) => {
    const [x2 = 0, y2 = 0] = ring[(index + 1) % ring.length] ?? [];
    return sum + x1 * y2 - x2 * y1;
  }, 0);
}

/** Google cuts a hole only where a ring winds against the outer ring, and files do not always. */
function pathsOf(rings: Position[][]): google.maps.LatLngLiteral[][] {
  const [outer, ...holes] = rings;
  if (!outer) return [];
  const outerSign = Math.sign(signedArea(outer));
  return [
    outer,
    ...holes.map((hole) => (Math.sign(signedArea(hole)) === outerSign ? hole.toReversed() : hole)),
  ].map((ring) => ring.map(toLatLng));
}

const zBase = (id: MapLayerId): number =>
  (LAYER_ORDER.indexOf(id) - LAYER_ORDER.length) * LAYER_Z_RANGE;

/** The second click of a double-click can hit something else, after the first moved the map. */
const isRepeatClick = ({ domEvent }: google.maps.MapMouseEvent): boolean =>
  'detail' in domEvent && domEvent.detail > 1;

function plainMapType(): google.maps.MapType {
  return {
    alt: null,
    name: null,
    minZoom: 0,
    maxZoom: MAX_GOOGLE_ZOOM,
    projection: null,
    radius: EARTH_RADIUS_M,
    tileSize: new google.maps.Size(TILE_SIZE_PX, TILE_SIZE_PX),
    getTile: (_coord, _zoom, ownerDocument) => {
      const tile = ownerDocument.createElement('div');
      tile.style.width = `${String(TILE_SIZE_PX)}px`;
      tile.style.height = `${String(TILE_SIZE_PX)}px`;
      tile.style.backgroundColor = PLAIN_BACKGROUND;
      return tile;
    },
    releaseTile: () => {},
  };
}

function dashedLine(
  map: google.maps.Map,
  ring: Position[],
  { stroke, strokeWidth }: PolygonStyle,
  zIndex: number,
): google.maps.Polyline {
  const [dash = 0, gap = 0] = DASH_PATTERN;
  return new google.maps.Polyline({
    map,
    path: ring.map(toLatLng),
    zIndex,
    clickable: false,
    strokeOpacity: 0,
    icons: [
      {
        // A vertical stroke of one dash, scaled to the line width and repeated along the ring.
        icon: {
          path: `M 0,${String(-dash / 2)} 0,${String(dash / 2)}`,
          strokeColor: stroke,
          strokeOpacity: 1,
          strokeWeight: strokeWidth,
          scale: strokeWidth,
        },
        offset: '0',
        repeat: `${String((dash + gap) * strokeWidth)}px`,
      },
    ],
  });
}

function removeOverlays(overlays: Overlay[]): void {
  for (const overlay of overlays) {
    google.maps.event.clearInstanceListeners(overlay);
    overlay.setMap(null);
  }
}

export const createGoogleAdapter: CreateMapAdapter = async (options) => {
  // A div of its own, removed with the map: Google cannot remove a map, and a new map can come
  // into the same container before this one is gone (Strict Mode, or the demo map after a
  // rejected key).
  const element = document.createElement('div');
  element.style.width = '100%';
  element.style.height = '100%';
  options.container.append(element);
  const map = new google.maps.Map(element, {
    center: toLatLng(options.centre),
    zoom: options.zoom + GOOGLE_ZOOM_OFFSET,
    // Google's default controls, with its switch top-right: the top left holds our controls.
    mapTypeControlOptions: { position: google.maps.ControlPosition.TOP_RIGHT },
    // North-up and flat, like the cadastral plans users know.
    tilt: 0,
    // A place icon counts as empty map.
    clickableIcons: false,
  });
  map.mapTypes.set(PLAIN_MAP_TYPE_ID, plainMapType());
  map.setMapTypeId(MAP_TYPE_IDS[options.baseMap]);

  const drawn = new Map<MapLayerId, DrawnLayer>();
  const selection = new Map<MapLayerId, string | null>();
  const clickHandlers = new Set<(click: FeatureClick | null) => void>();
  let openSession: EditSession | null = null;

  // During an edit no overlay takes a click, so the pointer reaches Terra Draw.
  const isClickable = (layer: PolygonLayer): boolean => layer.interactive && openSession === null;
  const updateClickable = (): void => {
    for (const { layer, polygons } of drawn.values()) {
      for (const polygon of polygons) polygon.setOptions({ clickable: isClickable(layer) });
    }
  };
  const report = (event: google.maps.MapMouseEvent, click: FeatureClick | null): void => {
    if (openSession || isRepeatClick(event)) return;
    clickHandlers.forEach((handler) => {
      handler(click);
    });
  };
  map.addListener('click', (event: google.maps.MapMouseEvent) => {
    report(event, null);
  });

  const drawHighlight = (entry: DrawnLayer): void => {
    removeOverlays(entry.highlight);
    entry.highlight = [];
    const { layer } = entry;
    const featureId = selection.get(layer.id);
    const feature = layer.features.find(({ id }) => id === featureId);
    if (!layer.visible || !layer.highlight || !feature) return;
    const { stroke, strokeWidth } = layer.highlight;
    entry.highlight = partsOf(feature.geometry).map(
      (rings) =>
        new google.maps.Polygon({
          map,
          paths: pathsOf(rings),
          zIndex: zBase(layer.id) + HIGHLIGHT_Z,
          clickable: false,
          fillOpacity: 0,
          strokeColor: stroke,
          strokeOpacity: 1,
          strokeWeight: strokeWidth,
        }),
    );
  };

  const drawLayer = (layer: PolygonLayer): DrawnLayer => {
    const entry: DrawnLayer = { layer, polygons: [], lines: [], highlight: [] };
    if (!layer.visible) return entry;
    layer.features.forEach(({ id, geometry, style }, index) => {
      // Later features lie above earlier ones, as on the demo map.
      const zIndex = zBase(layer.id) + 2 * index;
      for (const rings of partsOf(geometry)) {
        const polygon = new google.maps.Polygon({
          map,
          paths: pathsOf(rings),
          zIndex,
          clickable: isClickable(layer),
          fillColor: style.fill,
          fillOpacity: style.fillOpacity,
          strokeColor: style.stroke,
          strokeOpacity: layer.dashed ? 0 : 1,
          strokeWeight: style.strokeWidth,
        });
        polygon.addListener('click', (event: google.maps.PolyMouseEvent) => {
          report(event, { layerId: layer.id, featureId: id });
        });
        entry.polygons.push(polygon);
        if (layer.dashed) {
          entry.lines.push(...rings.map((ring) => dashedLine(map, ring, style, zIndex + 1)));
        }
      }
    });
    return entry;
  };

  const removeLayer = ({ polygons, lines, highlight }: DrawnLayer): void => {
    removeOverlays([...polygons, ...lines, ...highlight]);
  };

  const adapter: MapAdapter = {
    setLayer: (layer) => {
      const old = drawn.get(layer.id);
      if (old) removeLayer(old);
      const entry = drawLayer(layer);
      drawn.set(layer.id, entry);
      drawHighlight(entry);
    },
    setBaseMap: (baseMap) => {
      map.setMapTypeId(MAP_TYPE_IDS[baseMap]);
    },
    setSelection: (layerId, featureId) => {
      selection.set(layerId, featureId);
      const entry = drawn.get(layerId);
      if (entry) drawHighlight(entry);
    },
    fitBounds: ([west, south, east, north], maxZoom) => {
      // Google's fit has no zoom limit, so the map has one until the fit is done.
      const limited = maxZoom !== undefined;
      map.setOptions({ maxZoom: limited ? maxZoom + GOOGLE_ZOOM_OFFSET : null });
      if (limited) {
        google.maps.event.addListenerOnce(map, 'idle', () => {
          map.setOptions({ maxZoom: null });
        });
      }
      map.fitBounds({ west, south, east, north }, FIT_PADDING_PX);
    },
    onClick: (handler) => {
      // A wrapper, so that the same handler can be subscribed twice and unsubscribed once.
      const subscribed = (click: FeatureClick | null): void => {
        handler(click);
      };
      clickHandlers.add(subscribed);
      return () => {
        clickHandlers.delete(subscribed);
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
          updateClickable();
        },
      };
      openSession = session;
      updateClickable();
      return session;
    },
    destroy: () => {
      // Terra Draw cannot remove its layers from a map that is gone.
      openSession?.stop();
      drawn.forEach(removeLayer);
      drawn.clear();
      google.maps.event.clearInstanceListeners(map);
      element.remove();
    },
  };
  return adapter;
};
