import type { Position } from 'geojson';
import { describe, expect, it } from 'vitest';
import { areaHa } from '@/gis/area';
import { stereo70ToWgs84 } from '@/gis/projection';

/** A square in the Stereo 70 plane near Slobozia, returned as a WGS84 ring. */
function squareRing(sizeM: number, offsetM = 0): Position[] {
  const [x, y] = [690_000 + offsetM, 340_000 + offsetM];
  return [
    [x, y],
    [x + sizeM, y],
    [x + sizeM, y + sizeM],
    [x, y + sizeM],
    [x, y],
  ].map(stereo70ToWgs84);
}

describe('areaHa', () => {
  it('measures in the Stereo 70 plane, like official documents', () => {
    expect(areaHa({ type: 'Polygon', coordinates: [squareRing(1000)] })).toBeCloseTo(100, 3);
  });

  it('gives the same area for both ring directions', () => {
    const coordinates = [squareRing(1000).reverse()];
    expect(areaHa({ type: 'Polygon', coordinates })).toBeCloseTo(100, 3);
  });

  it('subtracts holes', () => {
    const coordinates = [squareRing(1000), squareRing(500, 100)];
    expect(areaHa({ type: 'Polygon', coordinates })).toBeCloseTo(75, 3);
  });

  it('adds the parts of a multi-part parcel', () => {
    const coordinates = [[squareRing(1000)], [squareRing(500, 2000)]];
    expect(areaHa({ type: 'MultiPolygon', coordinates })).toBeCloseTo(125, 3);
  });
});
