/** The boundary editor of the Google map: the shared Terra Draw session over Google Maps (AD-5). */
import type { Polygon } from 'geojson';
import { TerraDrawGoogleMapsAdapter } from 'terra-draw-google-maps-adapter';
import type { EditCallbacks, EditSession } from '../adapter';
import { startTerraDrawSession, TERRA_DRAW_ADAPTER_CONFIG } from '../terraDrawSession';

/** Throws when Terra Draw refuses the boundary. The map is then as before. */
export function startEditSession(
  map: google.maps.Map,
  geometry: Polygon,
  callbacks: EditCallbacks,
): EditSession {
  return startTerraDrawSession(
    new TerraDrawGoogleMapsAdapter({
      lib: google.maps,
      map,
      // Terra Draw draws in a Data layer of its own, which it removes when it stops.
      isolatedData: true,
      ...TERRA_DRAW_ADAPTER_CONFIG,
    }),
    geometry,
    callbacks,
  );
}
