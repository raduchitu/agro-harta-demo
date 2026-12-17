import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MapAdapter, MapOptions } from '@/map/adapter';

const fakes = vi.hoisted(() => ({
  google: {} as unknown as MapAdapter,
  demo: {} as unknown as MapAdapter,
  importLibrary: vi.fn<() => Promise<unknown>>(),
  setOptions: vi.fn(),
  createGoogleAdapter: vi.fn<() => Promise<MapAdapter>>(),
}));

vi.mock('@googlemaps/js-api-loader', () => ({
  importLibrary: fakes.importLibrary,
  setOptions: fakes.setOptions,
}));
vi.mock('@/map/google/createGoogleAdapter', () => ({
  createGoogleAdapter: fakes.createGoogleAdapter,
}));
vi.mock('@/map/fallback/createFallbackAdapter', () => ({
  createFallbackAdapter: () => Promise.resolve(fakes.demo),
}));

const OPTIONS: MapOptions = {
  container: {} as HTMLElement,
  centre: [0, 0],
  zoom: 1,
  baseMap: 'satellite',
};

/** A fresh module, because the failure lasts until the page reloads. */
async function load(key: string) {
  vi.stubEnv('VITE_GOOGLE_MAPS_API_KEY', key);
  vi.resetModules();
  const { createMapAdapter } = await import('@/map/createMapAdapter');
  const googleMaps = await import('@/map/google/googleMaps');
  return { createMapAdapter, ...googleMaps };
}

describe('choice of the map', () => {
  const browserWindow: { gm_authFailure?: () => void } = {};
  const warn = vi.spyOn(console, 'warn');

  beforeEach(() => {
    delete browserWindow.gm_authFailure;
    vi.stubGlobal('window', browserWindow);
    warn.mockReset().mockImplementation(() => {});
    fakes.importLibrary.mockReset().mockResolvedValue({});
    fakes.setOptions.mockReset();
    fakes.createGoogleAdapter.mockReset().mockResolvedValue(fakes.google);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('is the demo map without a key, and never asks for the Google script', async () => {
    const { createMapAdapter } = await load('');
    await expect(createMapAdapter(OPTIONS)).resolves.toBe(fakes.demo);
    expect(fakes.setOptions).not.toHaveBeenCalled();
    expect(fakes.importLibrary).not.toHaveBeenCalled();
  });

  it('is Google with a key, in Romanian, and loads the script once', async () => {
    const { createMapAdapter, hasGoogleMapsFailed } = await load('test-key');
    await expect(createMapAdapter(OPTIONS)).resolves.toBe(fakes.google);
    await expect(createMapAdapter(OPTIONS)).resolves.toBe(fakes.google);
    expect(fakes.setOptions).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ key: 'test-key', language: 'ro', region: 'RO' }),
    );
    expect(fakes.importLibrary).toHaveBeenCalledOnce();
    expect(hasGoogleMapsFailed()).toBe(false);
  });

  it('is the demo map when the script fails, and warns once', async () => {
    fakes.importLibrary.mockRejectedValue(new Error('could not load'));
    const { createMapAdapter, hasGoogleMapsFailed } = await load('test-key');
    await expect(createMapAdapter(OPTIONS)).resolves.toBe(fakes.demo);
    await expect(createMapAdapter(OPTIONS)).resolves.toBe(fakes.demo);
    expect(hasGoogleMapsFailed()).toBe(true);
    expect(warn).toHaveBeenCalledOnce();
    expect(fakes.createGoogleAdapter).not.toHaveBeenCalled();
  });

  it('is the demo map when the Google map cannot be created', async () => {
    fakes.createGoogleAdapter.mockRejectedValue(new Error('no map'));
    const { createMapAdapter, hasGoogleMapsFailed } = await load('test-key');
    await expect(createMapAdapter(OPTIONS)).resolves.toBe(fakes.demo);
    expect(hasGoogleMapsFailed()).toBe(true);
  });

  it('turns every later map into the demo map after Google rejects the key', async () => {
    const { createMapAdapter, subscribeToGoogleMapsFailure } = await load('test-key');
    await expect(createMapAdapter(OPTIONS)).resolves.toBe(fakes.google);
    const listener = vi.fn();
    subscribeToGoogleMapsFailure(listener);

    browserWindow.gm_authFailure?.();
    browserWindow.gm_authFailure?.();

    expect(listener).toHaveBeenCalledOnce();
    expect(warn).toHaveBeenCalledOnce();
    await expect(createMapAdapter(OPTIONS)).resolves.toBe(fakes.demo);
    expect(fakes.createGoogleAdapter).toHaveBeenCalledOnce();
  });

  it('tells no listener after it unsubscribed', async () => {
    const { markGoogleMapsFailed, subscribeToGoogleMapsFailure } = await load('test-key');
    const listener = vi.fn();
    subscribeToGoogleMapsFailure(listener)();
    markGoogleMapsFailed('test');
    expect(listener).not.toHaveBeenCalled();
  });
});
