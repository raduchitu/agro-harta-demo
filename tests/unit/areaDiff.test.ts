import type { Position } from 'geojson';
import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import type { AreaGeometry } from '@/domain/types';
import { areaHa } from '@/gis/area';
import { areaDiff, COORDINATE_DECIMALS } from '@/gis/areaDiff';
import { stereo70ToWgs84 } from '@/gis/projection';

const TOLERANCE_HA = 0.01;
const { parcels } = generateSeed({ referenceDate: '2026-06-01' });

/** A closed boundary from points in metres, around a place in southern Romania. */
function boundary(points: Position[]) {
  const ring = points.map(([x = 0, y = 0]) => stereo70ToWgs84([600_000 + x, 330_000 + y]));
  return { type: 'Polygon' as const, coordinates: [[...ring, ring[0] ?? []]] };
}

const landHa = (land: AreaGeometry | null): number => (land ? areaHa(land) : 0);

/** 4 ha. */
const SQUARE = boundary([
  [0, 0],
  [200, 0],
  [200, 200],
  [0, 200],
]);
/** The north-east corner further out: 2 ha more. */
const GROWN = boundary([
  [0, 0],
  [200, 0],
  [300, 300],
  [0, 200],
]);
/** The north-east corner further in: 2 ha less. */
const SHRUNK = boundary([
  [0, 0],
  [200, 0],
  [100, 100],
  [0, 200],
]);
/** The south-west corner further out, by 1 ha, and the north-east one further in, by 2 ha. */
const BOTH = boundary([
  [-50, -50],
  [200, 0],
  [100, 100],
  [0, 200],
]);
const MOVED = boundary([
  [100, 0],
  [300, 0],
  [300, 200],
  [100, 200],
]);

describe('the difference of two boundaries', () => {
  it.each([
    ['grew', GROWN, { modifiedHa: 6, added: 2, removed: 0 }],
    ['shrank', SHRUNK, { modifiedHa: 2, added: 0, removed: 2 }],
    ['grew at one corner and shrank at another', BOTH, { modifiedHa: 3, added: 1, removed: 2 }],
    ['moved', MOVED, { modifiedHa: 4, added: 2, removed: 2 }],
  ])('has the figures and the land of a parcel that %s', (_case, modified, expected) => {
    const diff = areaDiff(SQUARE, modified);
    expect(diff.originalHa).toBeCloseTo(4, 4);
    expect(diff.modifiedHa).toBeCloseTo(expected.modifiedHa, 4);
    expect(diff.differenceHa).toBeCloseTo(expected.modifiedHa - 4, 4);
    expect(landHa(diff.added)).toBeCloseTo(expected.added, 3);
    expect(landHa(diff.removed)).toBeCloseTo(expected.removed, 3);
  });

  it('has no land in a direction without a change', () => {
    expect(areaDiff(SQUARE, GROWN).removed).toBeNull();
    expect(areaDiff(SQUARE, SHRUNK).added).toBeNull();
  });

  it('has no land and no hectares for a boundary that did not change', () => {
    expect(areaDiff(SQUARE, SQUARE)).toMatchObject({ differenceHa: 0, added: null, removed: null });
  });

  it.each(parcels.map(({ number, geometryOriginal }) => [number, geometryOriginal] as const))(
    'has no land when only the edit session rounded parcel %s',
    (_number, original) => {
      if (original.type !== 'Polygon') throw new Error('Not a polygon');
      const rounded: AreaGeometry = {
        type: 'Polygon',
        coordinates: original.coordinates.map((ring) =>
          ring.map((position) =>
            position.map((value) => Number(value.toFixed(COORDINATE_DECIMALS))),
          ),
        ),
      };
      const { added, removed, differenceHa } = areaDiff(original, rounded);
      expect({ added, removed }).toEqual({ added: null, removed: null });
      expect(Math.abs(differenceHa)).toBeLessThan(0.00001);
    },
  );

  it('compares a boundary of several parts, also with heights', () => {
    const withHeights = SQUARE.coordinates.map((ring) => ring.map((point) => [...point, 85]));
    const second = boundary([
      [400, 0],
      [500, 0],
      [500, 100],
      [400, 100],
    ]);
    const original: AreaGeometry = {
      type: 'MultiPolygon',
      coordinates: [withHeights, second.coordinates],
    };
    const { added, removed, differenceHa } = areaDiff(original, GROWN);
    expect(landHa(added)).toBeCloseTo(2, 3);
    expect(landHa(removed)).toBeCloseTo(1, 3);
    expect(differenceHa).toBeCloseTo(1, 3);
  });

  it.each([GROWN, SHRUNK, BOTH, MOVED])('equals the added minus the removed land', (modified) => {
    const { originalHa, modifiedHa, differenceHa, added, removed } = areaDiff(SQUARE, modified);
    expect(differenceHa).toBe(modifiedHa - originalHa);
    expect(Math.abs(differenceHa - (landHa(added) - landHa(removed)))).toBeLessThan(TOLERANCE_HA);
  });
});
