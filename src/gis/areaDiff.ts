import { difference } from '@turf/difference';
import { feature, featureCollection } from '@turf/helpers';
import type { Position } from 'geojson';
import type { AreaGeometry } from '@/domain/types';
import { areaHa } from './area';

/** The decimals of every edited boundary: Terra Draw refuses more. Nine are about 0.1 mm. */
export const COORDINATE_DECIMALS = 9;

export interface AreaDiff {
  originalHa: number;
  modifiedHa: number;
  /** Positive when the parcel grew. */
  differenceHa: number;
  /** Land inside the modified boundary only. */
  added: AreaGeometry | null;
  /** Land inside the original boundary only. */
  removed: AreaGeometry | null;
}

const roundRing = (ring: Position[]): Position[] =>
  ring.map(([x = 0, y = 0]) => [
    Number(x.toFixed(COORDINATE_DECIMALS)),
    Number(y.toFixed(COORDINATE_DECIMALS)),
  ]);

function rounded(geometry: AreaGeometry): AreaGeometry {
  return geometry.type === 'Polygon'
    ? { type: 'Polygon', coordinates: geometry.coordinates.map(roundRing) }
    : {
        type: 'MultiPolygon',
        coordinates: geometry.coordinates.map((rings) => rings.map(roundRing)),
      };
}

const landOnlyIn = (geometry: AreaGeometry, other: AreaGeometry): AreaGeometry | null =>
  difference(featureCollection([feature(geometry), feature(other)]))?.geometry ?? null;

/** What an edit changed. The two boundaries must not cross themselves. */
export function areaDiff(original: AreaGeometry, modified: AreaGeometry): AreaDiff {
  const originalHa = areaHa(original);
  const modifiedHa = areaHa(modified);
  // An edited boundary is rounded and the imported one is not. Without rounding both, nearly every
  // unchanged side would have a strip of changed land.
  const before = rounded(original);
  const after = rounded(modified);
  return {
    originalHa,
    modifiedHa,
    differenceHa: modifiedHa - originalHa,
    added: landOnlyIn(after, before),
    removed: landOnlyIn(before, after),
  };
}
