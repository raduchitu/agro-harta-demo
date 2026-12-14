import type { Polygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import { boundsOf, parcelView } from '@/map/bounds';

const METRES_PER_DEGREE = 111_320;
const [WEST, SOUTH] = [26.33, 44.64];

/** A rectangle of this size, in metres. */
function rectangle(widthM: number, heightM: number): Polygon {
  const north = SOUTH + heightM / METRES_PER_DEGREE;
  const middle = ((SOUTH + north) / 2) * (Math.PI / 180);
  const east = WEST + widthM / (METRES_PER_DEGREE * Math.cos(middle));
  return {
    type: 'Polygon',
    coordinates: [
      [
        [WEST, SOUTH],
        [east, SOUTH],
        [east, north],
        [WEST, north],
        [WEST, SOUTH],
      ],
    ],
  };
}

describe('the view of a parcel', () => {
  it('has a largest zoom and the exact box for every demo parcel', () => {
    for (const { geometryOriginal } of generateSeed({ referenceDate: '2026-06-01' }).parcels) {
      expect(parcelView(geometryOriginal)).toEqual({
        bounds: boundsOf([geometryOriginal]),
        maxZoom: 13,
      });
    }
  });

  it('has no largest zoom and a third more on each side for a parcel of 200 m', () => {
    const { bounds, maxZoom } = parcelView(rectangle(150, 200));
    const height = 200 / METRES_PER_DEGREE;
    expect(maxZoom).toBeUndefined();
    expect(bounds[1]).toBeCloseTo(SOUTH - height / 3, 8);
    expect(bounds[3]).toBeCloseTo(SOUTH + height + height / 3, 8);
    // The same centre, and 5/3 of the width.
    const [west, , east] = boundsOf([rectangle(150, 200)]) ?? [0, 0, 0, 0];
    expect(bounds[0] + bounds[2]).toBeCloseTo(west + east, 8);
    expect(bounds[2] - bounds[0]).toBeCloseTo(((east - west) * 5) / 3, 8);
  });

  it.each([
    ['299 m high', 100, 299, undefined],
    ['301 m high', 100, 301, 13],
    ['299 m wide', 299, 100, undefined],
    ['301 m wide', 301, 100, 13],
  ])('uses the longer side: a parcel %s', (_case, widthM, heightM, expected) => {
    expect(parcelView(rectangle(widthM, heightM)).maxZoom).toBe(expected);
  });
});
