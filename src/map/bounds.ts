import { bbox } from '@turf/bbox';
import { geometryCollection } from '@turf/helpers';
import type { AreaGeometry } from '@/domain/types';
import type { Bounds } from './adapter';

/** The box around all geometries, or `null` when there are none. */
export function boundsOf(geometries: AreaGeometry[]): Bounds | null {
  if (geometries.length === 0) return null;
  const [west, south, east, north] = bbox(geometryCollection(geometries));
  return [west, south, east, north];
}
