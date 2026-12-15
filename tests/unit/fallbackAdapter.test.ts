import type { Polygon } from 'geojson';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { EditSession, MapAdapter } from '@/map/adapter';
import { createFallbackAdapter } from '@/map/fallback/createFallbackAdapter';

const fakes = vi.hoisted(() => ({
  /** What happened to the map and the sessions, in order. */
  calls: [] as string[],
  clickMap: (() => {}) as (event: unknown) => void,
  sessionCount: 0,
}));

vi.mock('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url', () => ({ default: '' }));
vi.mock('maplibre-gl/dist/maplibre-gl.css', () => ({}));
vi.mock('maplibre-gl', () => ({
  setWorkerUrl: () => {},
  NavigationControl: vi.fn(),
  ScaleControl: vi.fn(),
  Map: class {
    addControl() {}
    setLayoutProperty() {}
    once(_event: string, handler: () => void) {
      handler();
    }
    on(_event: string, handler: (event: unknown) => void) {
      fakes.clickMap = handler;
    }
    queryRenderedFeatures() {
      return [];
    }
    remove() {
      fakes.calls.push('remove map');
    }
  },
}));
vi.mock('@/map/fallback/editSession', () => ({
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

const SQUARE: Polygon = { type: 'Polygon', coordinates: [] };

describe('edit session of the fallback adapter', () => {
  let adapter: MapAdapter;
  const onClick = vi.fn();
  const startEdit = () => adapter.startEdit(SQUARE, { onChange: () => {} });
  const clickEmptyMap = () => {
    fakes.clickMap({ point: { x: 0, y: 0 }, originalEvent: { detail: 1 } });
  };

  beforeEach(async () => {
    fakes.calls.length = 0;
    fakes.sessionCount = 0;
    onClick.mockReset();
    adapter = await createFallbackAdapter({
      container: {} as HTMLElement,
      centre: [0, 0],
      zoom: 1,
      baseMap: 'off',
    });
    adapter.onClick(onClick);
  });

  it('stops click reports until it ends', () => {
    const session = startEdit();
    clickEmptyMap();
    expect(onClick).not.toHaveBeenCalled();
    session.stop();
    clickEmptyMap();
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
    expect(fakes.calls).toEqual(['stop session 1']);
    first.stop();
    expect(fakes.calls).toEqual(['stop session 1']);
    clickEmptyMap();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('ends before the map is removed', () => {
    startEdit();
    adapter.destroy();
    expect(fakes.calls).toEqual(['stop session 1', 'remove map']);
  });
});
