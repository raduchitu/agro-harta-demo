import { useSyncExternalStore } from 'react';
import type { CreateMapAdapter } from './adapter';
import { createFallbackAdapter } from './fallback/createFallbackAdapter';
import { createGoogleAdapter } from './google/createGoogleAdapter';
import {
  hasGoogleMapsFailed,
  loadGoogleMaps,
  markGoogleMapsFailed,
  subscribeToGoogleMapsFailure,
} from './google/googleMaps';

/** From `google_apy_key_demo`, through `vite.config.ts`. Empty in the browser test build. */
const GOOGLE_MAPS_KEY: string = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '';

const isDemoMap = (): boolean => GOOGLE_MAPS_KEY === '' || hasGoogleMapsFailed();

/** Drives the "demo map" label. It turns true when Google fails, and stays so until a reload. */
export function useIsDemoMap(): boolean {
  return useSyncExternalStore(subscribeToGoogleMapsFailure, isDemoMap);
}

/** Google Maps with a key, until Google fails; the demo map otherwise (AD-4, E05-REQ-11). */
export const createMapAdapter: CreateMapAdapter = async (options) => {
  if (isDemoMap()) return createFallbackAdapter(options);
  try {
    await loadGoogleMaps(GOOGLE_MAPS_KEY);
    return await createGoogleAdapter(options);
  } catch (error) {
    // Every map follows the label, so a map that cannot be Google makes them all demo maps.
    markGoogleMapsFailed(error);
    return createFallbackAdapter(options);
  }
};
