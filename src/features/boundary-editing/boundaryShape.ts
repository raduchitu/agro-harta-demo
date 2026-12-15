/** Which boundaries can be edited and saved, without React. */
import { kinks } from '@turf/kinks';
import type { Polygon, Position } from 'geojson';
import { exceedsArea } from '@/domain/parcel';
import type { AreaGeometry } from '@/domain/types';
import { areaHa } from '@/gis/area';
import { wgs84ToStereo70 } from '@/gis/projection';

/** Neighbouring points closer than this count as one. Real files have repeated points. */
const SAME_POINT_M = 0.001;

const isSamePoint = (a: Position, b: Position): boolean => {
  const [x1 = 0, y1 = 0] = wgs84ToStereo70(a);
  const [x2 = 0, y2 = 0] = wgs84ToStereo70(b);
  return Math.hypot(x2 - x1, y2 - y1) < SAME_POINT_M;
};

/** The points of a closed ring, unchanged, without the closing point and without repeated points. */
function distinctPoints(ring: Position[]): Position[] {
  const points: Position[] = [];
  for (const point of ring) {
    const previous = points.at(-1);
    if (!previous || !isSamePoint(previous, point)) points.push(point);
  }
  // The last point is a neighbour of the first one. In a closed ring it is the same point.
  const [first] = points;
  while (first && points.length > 1 && isSamePoint(points.at(-1) ?? first, first)) points.pop();
  return points;
}

/**
 * The boundary as one polygon, or `null` for several parts or a hole, which are read-only (AD-5).
 * Without repeated points: the editor would show two handles in one place.
 */
export function editablePolygon(geometry: AreaGeometry): Polygon | null {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const [rings] = polygons;
  const [ring] = rings ?? [];
  if (!rings || !ring || polygons.length > 1 || rings.length > 1) return null;
  const points = distinctPoints(ring);
  const [first] = points;
  // Too few points make no polygon. The ring stays as it is, so that the editor opens and says why.
  if (!first || points.length < 3) return { type: 'Polygon', coordinates: rings };
  return { type: 'Polygon', coordinates: [[...points, first]] };
}

/** The keys of the messages under `problem` in the texts. */
export type ShapeProblem = 'tooFewPoints' | 'crossing' | 'noArea';

/** Why a boundary without holes cannot be saved, or `null` when it can. */
export function shapeProblem(polygon: Polygon): ShapeProblem | null {
  const points = distinctPoints(polygon.coordinates[0] ?? []).map(wgs84ToStereo70);
  const [first] = points;
  if (!first || points.length < 3) return 'tooFewPoints';
  // Before the area, because the two halves of a symmetric "8" add up to zero.
  const crossings = kinks({ type: 'Polygon', coordinates: [[...points, first]] });
  if (crossings.features.length > 0) return 'crossing';
  return exceedsArea(areaHa(polygon), 0) ? null : 'noArea';
}
