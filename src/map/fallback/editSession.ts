/** The boundary editor of the demo map: the shared Terra Draw session over MapLibre (AD-5). */
import type { Polygon } from 'geojson';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter';
import type { EditCallbacks, EditSession } from '../adapter';
import { startTerraDrawSession, TERRA_DRAW_ADAPTER_CONFIG } from '../terraDrawSession';

/** Throws when Terra Draw refuses the boundary. The map is then as before. */
export function startEditSession(
  map: MapLibreMap,
  geometry: Polygon,
  callbacks: EditCallbacks,
): EditSession {
  return startTerraDrawSession(
    new TerraDrawMapLibreGLAdapter({ map, ...TERRA_DRAW_ADAPTER_CONFIG }),
    geometry,
    callbacks,
  );
}
