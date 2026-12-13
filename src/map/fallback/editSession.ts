import type { Polygon } from 'geojson';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { NotImplementedError } from '@/lib/errors';
import type { EditCallbacks, EditSession } from '../adapter';

// TODO(3.1): TerraDraw with TerraDrawMapLibreGLAdapter and a select mode that allows dragging,
// adding and removing vertices. TODO(3.2): dragging the whole parcel.
export function startEditSession(
  _map: MapLibreMap,
  _geometry: Polygon,
  _callbacks: EditCallbacks,
): EditSession {
  throw new NotImplementedError('3.1');
}
