import type { CreateMapAdapter } from './adapter';
import { createFallbackAdapter } from './fallback/createFallbackAdapter';

/** Drives the "demo map" label. */
export const IS_DEMO_MAP = true;

// TODO(5.4): use createGoogleAdapter, and clear IS_DEMO_MAP, when VITE_GOOGLE_MAPS_API_KEY is set.
export const createMapAdapter: CreateMapAdapter = createFallbackAdapter;
