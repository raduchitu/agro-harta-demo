import type { Position } from 'geojson';
import type { AreaGeometry } from '@/domain/types';
import { wgs84ToStereo70 } from './projection';

const M2_PER_HA = 10_000;

/** Shoelace formula, in square metres. The ring is closed and in WGS84. */
function ringAreaM2(ring: Position[]): number {
  const points = ring.map(wgs84ToStereo70);
  const [originX = 0, originY = 0] = points[0] ?? [];
  let doubled = 0;
  let previous: Position | undefined;
  for (const [x = 0, y = 0] of points) {
    // Relative to the first point, to keep precision with six-digit coordinates.
    const current = [x - originX, y - originY];
    if (previous) {
      doubled += (previous[0] ?? 0) * (current[1] ?? 0) - (current[0] ?? 0) * (previous[1] ?? 0);
    }
    previous = current;
  }
  return Math.abs(doubled) / 2;
}

/**
 * Area in hectares, measured in the Stereo 70 plane like official Romanian documents.
 * The only area calculation in the application (AD-8). Do not use @turf/area: it measures on a
 * sphere and reads 0.2 to 0.3% lower.
 */
export function areaHa(geometry: AreaGeometry): number {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const squareMetres = polygons.reduce((total, [outer = [], ...holes]) => {
    const holesM2 = holes.reduce((sum, hole) => sum + ringAreaM2(hole), 0);
    return total + ringAreaM2(outer) - holesM2;
  }, 0);
  return squareMetres / M2_PER_HA;
}
