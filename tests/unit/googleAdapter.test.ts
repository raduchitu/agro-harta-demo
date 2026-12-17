import type { Polygon, Position } from 'geojson';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EditSession, MapAdapter, PolygonLayer, PolygonStyle } from '@/map/adapter';
import { createGoogleAdapter } from '@/map/google/createGoogleAdapter';
import { LAYER_ORDER, type MapLayerId } from '@/map/layers/order';

type Handler = (event: unknown) => void;

/** What the adapter did, in order, and what Google would hold. */
const fakes = vi.hoisted(() => ({
  calls: [] as string[],
  overlays: [] as FakeOverlay[],
  map: null as FakeMap | null,
  sessionCount: 0,
}));

vi.mock('@/map/google/editSession', () => ({
  startEditSession: (): EditSession => {
    fakes.sessionCount += 1;
    const name = `stop session ${String(fakes.sessionCount)}`;
    return {
      draft: () => SQUARE,
      replace: () => {},
      stop: () => {
        fakes.calls.push(name);
      },
    };
  },
}));

class Listening {
  listeners = new Map<string, Handler[]>();
  addListener(name: string, handler: Handler) {
    this.listeners.set(name, [...(this.listeners.get(name) ?? []), handler]);
    return { remove: () => {} };
  }
  fire(name: string, event: unknown) {
    this.listeners.get(name)?.forEach((handler) => {
      handler(event);
    });
  }
}

class FakeOverlay extends Listening {
  options: Record<string, unknown>;
  onMap = true;
  constructor(
    readonly kind: 'polygon' | 'polyline',
    options: Record<string, unknown>,
  ) {
    super();
    this.options = { ...options };
    fakes.overlays.push(this);
  }
  setOptions(options: Record<string, unknown>) {
    Object.assign(this.options, options);
  }
  setMap(map: unknown) {
    this.onMap = map !== null;
  }
}

class FakeMap extends Listening {
  mapTypes = new Map<string, google.maps.MapType>();
  mapTypeId = '';
  fits: unknown[] = [];
  constructor(
    readonly container: unknown,
    readonly options: Record<string, unknown>,
  ) {
    super();
    fakes.map = this;
  }
  setMapTypeId(id: string) {
    this.mapTypeId = id;
  }
  setOptions(options: Record<string, unknown>) {
    Object.assign(this.options, options);
  }
  fitBounds(bounds: unknown, padding: unknown) {
    this.fits.push([bounds, padding]);
  }
}

const GOOGLE_MAPS = {
  Map: FakeMap,
  Polygon: class extends FakeOverlay {
    constructor(options: Record<string, unknown>) {
      super('polygon', options);
    }
  },
  Polyline: class extends FakeOverlay {
    constructor(options: Record<string, unknown>) {
      super('polyline', options);
    }
  },
  Size: class {
    constructor(
      readonly width: number,
      readonly height: number,
    ) {}
  },
  ControlPosition: { TOP_RIGHT: 'top right' },
  event: {
    addListenerOnce: (instance: Listening, name: string, handler: Handler) =>
      instance.addListener(name, handler),
    clearInstanceListeners: (instance: Listening) => {
      instance.listeners.clear();
    },
  },
};

const SQUARE: Polygon = {
  type: 'Polygon',
  coordinates: [
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
      [0, 0],
    ],
  ],
};
const STYLE: PolygonStyle = {
  fill: '#00ff00',
  fillOpacity: 0.5,
  stroke: '#000000',
  strokeWidth: 2,
};
const HIGHLIGHT = { stroke: '#22d3ee', strokeWidth: 4 };
/** Terra Draw draws its handles from this z-index up. */
const TERRA_DRAW_LOWEST_Z = 10;

function layer(id: MapLayerId, changes: Partial<PolygonLayer> = {}): PolygonLayer {
  return {
    id,
    // The fill names the layer, so that a test can find its overlays.
    features: [
      { id: `${id}-a`, geometry: SQUARE, style: { ...STYLE, fill: id } },
      { id: `${id}-b`, geometry: SQUARE, style: { ...STYLE, fill: id } },
    ],
    visible: true,
    interactive: true,
    dashed: false,
    highlight: HIGHLIGHT,
    legend: [],
    ...changes,
  };
}

const onMap = (kind: FakeOverlay['kind'] = 'polygon') =>
  fakes.overlays.filter((overlay) => overlay.onMap && overlay.kind === kind);
const zOf = (overlay: FakeOverlay | undefined) => Number(overlay?.options['zIndex']);
const mapOf = () => {
  if (!fakes.map) throw new Error('No map');
  return fakes.map;
};
const click = (detail = 1) => ({ domEvent: { detail } });

describe('Google adapter', () => {
  let adapter: MapAdapter;
  const onClick = vi.fn();
  const container = { append: vi.fn() };
  const mapElement = {
    style: {},
    remove: () => {
      fakes.calls.push('remove map element');
    },
  };

  beforeEach(async () => {
    fakes.calls.length = 0;
    fakes.overlays.length = 0;
    fakes.sessionCount = 0;
    onClick.mockReset();
    vi.stubGlobal('google', { maps: GOOGLE_MAPS });
    vi.stubGlobal('document', { createElement: () => mapElement });
    adapter = await createGoogleAdapter({
      container: container as unknown as HTMLElement,
      centre: [26.8, 44.3],
      zoom: 7,
      baseMap: 'satellite',
    });
    adapter.onClick(onClick);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('map', () => {
    it('lives in a full-size element of its own in the container', () => {
      expect(container.append).toHaveBeenCalledWith(mapElement);
      expect(mapOf().container).toBe(mapElement);
      expect(mapElement.style).toEqual({ width: '100%', height: '100%' });
    });

    it('counts one zoom level more than the demo map, with its type switch top right', () => {
      expect(mapOf().options).toMatchObject({
        center: { lng: 26.8, lat: 44.3 },
        zoom: 8,
        tilt: 0,
        clickableIcons: false,
        mapTypeControlOptions: { position: 'top right' },
      });
    });

    it.each([
      ['satellite', 'satellite'],
      ['street', 'roadmap'],
      ['off', 'off'],
    ] as const)('shows base map %s as Google map type %s', (baseMap, mapTypeId) => {
      adapter.setBaseMap(baseMap);
      expect(mapOf().mapTypeId).toBe(mapTypeId);
    });

    it('starts with the given base map', () => {
      expect(mapOf().mapTypeId).toBe('satellite');
    });

    it('draws the base map "off" as plain tiles', () => {
      const tile = mapOf()
        .mapTypes.get('off')
        ?.getTile({} as google.maps.Point, 1, {
          createElement: () => ({ style: {} }),
        } as unknown as Document) as HTMLElement;
      expect(tile.style.backgroundColor).toBe('#44403c');
    });
  });

  describe('fit', () => {
    const BOUNDS = [20, 43, 21, 44] as const;

    it('stays at most one level above the maximum zoom of the demo map, until the fit is done', () => {
      adapter.fitBounds([...BOUNDS], 13);
      expect(mapOf().options['maxZoom']).toBe(14);
      expect(mapOf().fits).toEqual([[{ west: 20, south: 43, east: 21, north: 44 }, 48]]);
      mapOf().fire('idle', undefined);
      expect(mapOf().options['maxZoom']).toBeNull();
    });

    it('has no zoom limit without a maximum zoom', () => {
      adapter.fitBounds([...BOUNDS], 13);
      adapter.fitBounds([...BOUNDS]);
      expect(mapOf().options['maxZoom']).toBeNull();
    });
  });

  describe('layers', () => {
    /** The z-indexes of a layer's feature polygons, in feature order. */
    const featureZ = (id: MapLayerId) =>
      onMap()
        .filter((overlay) => overlay.options['fillColor'] === id)
        .map(zOf);
    const highlights = () => onMap().filter((overlay) => overlay.options['fillOpacity'] === 0);

    it('stacks layers in LAYER_ORDER, whatever the order of the calls, below Terra Draw', () => {
      for (const id of [...LAYER_ORDER].reverse()) adapter.setLayer(layer(id));
      const stacked = LAYER_ORDER.flatMap(featureZ);
      expect(stacked).toEqual([...stacked].sort((a, b) => a - b));
      expect(new Set(stacked).size).toBe(stacked.length);
      expect(Math.max(...onMap().map(zOf))).toBeLessThan(TERRA_DRAW_LOWEST_Z);
    });

    it('draws each feature with the style of its layer', () => {
      adapter.setLayer(layer('parcels'));
      expect(onMap()[0]?.options).toMatchObject({
        fillColor: 'parcels',
        fillOpacity: 0.5,
        strokeColor: '#000000',
        strokeOpacity: 1,
        strokeWeight: 2,
      });
    });

    it('draws one polygon per part, and cuts a hole that winds like its outer ring', () => {
      const ring: Position[] = [
        [0, 0],
        [4, 0],
        [4, 4],
        [0, 4],
        [0, 0],
      ];
      const hole: Position[] = [
        [1, 1],
        [2, 1],
        [2, 2],
        [1, 2],
        [1, 1],
      ];
      adapter.setLayer(
        layer('parcels', {
          features: [
            {
              id: 'two-parts',
              geometry: { type: 'MultiPolygon', coordinates: [[ring, hole], [ring]] },
              style: STYLE,
            },
          ],
        }),
      );
      const [first, second] = onMap();
      expect(onMap()).toHaveLength(2);
      const paths = first?.options['paths'] as google.maps.LatLngLiteral[][];
      expect(paths[1]?.map(({ lng, lat }) => [lng, lat])).toEqual(hole.toReversed());
      expect(second?.options['paths']).toHaveLength(1);
    });

    it('draws a dashed outline as a repeated dash above its feature, with no solid outline', () => {
      adapter.setLayer(layer('physicalBlocks', { dashed: true }));
      const [polygon] = onMap();
      const [line] = onMap('polyline');
      expect(polygon?.options['strokeOpacity']).toBe(0);
      expect(onMap('polyline')).toHaveLength(2);
      expect(zOf(line)).toBe(zOf(polygon) + 1);
      expect(line?.options).toMatchObject({
        strokeOpacity: 0,
        clickable: false,
        icons: [
          {
            icon: { path: 'M 0,-1.5 0,1.5', strokeWeight: 2, scale: 2, strokeColor: '#000000' },
            repeat: '10px',
          },
        ],
      });
    });

    it('replaces the overlays of a layer that is set again, and draws none while it is hidden', () => {
      adapter.setLayer(layer('parcels'));
      adapter.setLayer(layer('parcels', { visible: false }));
      expect(onMap()).toEqual([]);
      adapter.setLayer(layer('parcels'));
      expect(onMap()).toHaveLength(2);
    });

    it('outlines the selected feature above its layer, and keeps it when the layer is set again', () => {
      adapter.setLayer(layer('physicalBlocks'));
      adapter.setLayer(layer('parcels'));
      adapter.setSelection('physicalBlocks', 'physicalBlocks-b');
      adapter.setLayer(layer('physicalBlocks'));
      const [outline] = highlights();
      expect(highlights()).toHaveLength(1);
      expect(outline?.options).toMatchObject({ strokeColor: '#22d3ee', strokeWeight: 4 });
      expect(outline?.options['clickable']).toBe(false);
      expect(zOf(outline)).toBeGreaterThan(Math.max(...featureZ('physicalBlocks')));
      expect(zOf(outline)).toBeLessThan(Math.min(...featureZ('parcels')));
    });

    it('outlines nothing for no selection, a hidden layer or a layer without a highlight', () => {
      adapter.setLayer(layer('parcels'));
      adapter.setSelection('parcels', 'parcels-a');
      adapter.setSelection('parcels', null);
      expect(highlights()).toEqual([]);
      adapter.setSelection('parcels', 'parcels-a');
      adapter.setLayer(layer('parcels', { visible: false }));
      expect(highlights()).toEqual([]);
      adapter.setLayer(layer('parcels', { highlight: undefined }));
      expect(highlights()).toEqual([]);
    });
  });

  describe('clicks', () => {
    beforeEach(() => {
      adapter.setLayer(layer('parcels'));
      adapter.setLayer(layer('comparisonOriginal', { interactive: false }));
    });
    const parcelB = () => onMap().filter(({ options }) => options['fillColor'] === 'parcels')[1];

    it('reports the clicked feature of an interactive layer', () => {
      parcelB()?.fire('click', click());
      expect(onClick).toHaveBeenCalledExactlyOnceWith({
        layerId: 'parcels',
        featureId: 'parcels-b',
      });
    });

    it('reports an empty click on the map', () => {
      mapOf().fire('click', click());
      expect(onClick).toHaveBeenCalledExactlyOnceWith(null);
    });

    it('ignores the second click of a double-click', () => {
      parcelB()?.fire('click', click(2));
      mapOf().fire('click', click(2));
      expect(onClick).not.toHaveBeenCalled();
    });

    it('lets clicks through a layer that is not interactive', () => {
      const clickable = onMap().map(({ options }) => [options['fillColor'], options['clickable']]);
      expect(clickable).toEqual([
        ['parcels', true],
        ['parcels', true],
        ['comparisonOriginal', false],
        ['comparisonOriginal', false],
      ]);
    });

    it('stops reporting once unsubscribed', () => {
      const other = vi.fn();
      adapter.onClick(other)();
      mapOf().fire('click', click());
      expect(other).not.toHaveBeenCalled();
      expect(onClick).toHaveBeenCalledOnce();
    });
  });

  describe('edit session', () => {
    const startEdit = () => adapter.startEdit(SQUARE, { onChange: () => {} });

    it('takes no click and reports none until it ends, then the clicks come back', () => {
      adapter.setLayer(layer('parcels'));
      const session = startEdit();
      adapter.setLayer(layer('insurance'));
      expect(onMap().map(({ options }) => options['clickable'])).toEqual([
        false,
        false,
        false,
        false,
      ]);
      onMap()[0]?.fire('click', click());
      mapOf().fire('click', click());
      expect(onClick).not.toHaveBeenCalled();

      session.stop();
      expect(onMap().every(({ options }) => options['clickable'] === true)).toBe(true);
      mapOf().fire('click', click());
      expect(onClick).toHaveBeenCalledExactlyOnceWith(null);
    });

    it('ends once, also when stop is called twice', () => {
      const session = startEdit();
      session.stop();
      session.stop();
      expect(fakes.calls).toEqual(['stop session 1']);
    });

    it('ends when another one starts, and its late stop leaves the other open', () => {
      const first = startEdit();
      startEdit();
      first.stop();
      expect(fakes.calls).toEqual(['stop session 1']);
      mapOf().fire('click', click());
      expect(onClick).not.toHaveBeenCalled();
    });

    it('ends before the map is removed with its element and overlays', () => {
      adapter.setLayer(layer('parcels'));
      startEdit();
      adapter.destroy();
      expect(fakes.calls).toEqual(['stop session 1', 'remove map element']);
      expect(onMap()).toEqual([]);
    });
  });
});
