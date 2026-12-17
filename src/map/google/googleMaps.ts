/**
 * Loads the Google Maps script once, and remembers when Google failed: a script that did not load
 * or a rejected key. From then on every map is the demo map, until the page reloads (E05-REQ-11).
 */
import { importLibrary, setOptions } from '@googlemaps/js-api-loader';

declare global {
  interface Window {
    /**
     * Google calls it when authentication fails: a wrong key (seen in the smoke of story 5.4) or a
     * restricted one. A spent daily quota is expected to end here too, but that is not verified.
     */
    gm_authFailure?: () => void;
  }
}

let failed = false;
const listeners = new Set<() => void>();
let loading: Promise<void> | null = null;

export const hasGoogleMapsFailed = (): boolean => failed;

/** Calls the listener once Google has failed. Returns "unsubscribe". */
export function subscribeToGoogleMapsFailure(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The reason goes to the console, once. It never holds the key. */
export function markGoogleMapsFailed(reason: unknown): void {
  if (failed) return;
  failed = true;
  console.warn('Google Maps failed; the demo map is shown until the page reloads.', reason);
  listeners.forEach((listener) => {
    listener();
  });
}

/** Rejects when the script does not load. A rejected key shows only later, through the flag. */
export function loadGoogleMaps(key: string): Promise<void> {
  loading ??= (async () => {
    window.gm_authFailure = () => {
      markGoogleMapsFailed('Google rejected the key');
    };
    setOptions({ key, v: 'weekly', language: 'ro', region: 'RO' });
    try {
      await importLibrary('maps');
    } catch (error) {
      markGoogleMapsFailed(error);
      throw error;
    }
  })();
  return loading;
}
