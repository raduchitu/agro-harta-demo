import type { Position } from 'geojson';
import { describe, expect, it } from 'vitest';
import type { AreaGeometry } from '@/domain/types';
import { editablePolygon, shapeProblem } from '@/features/boundary-editing/boundaryShape';
import { stereo70ToWgs84 } from '@/gis/projection';

/** Half a millimetre, below the 1 mm that makes two points one. */
const HALF_MM = 0.0005;
const TWO_MM = 0.002;

/** A closed boundary from points in metres, around a place in southern Romania. */
function boundary(points: Position[]) {
  const ring = points.map(([x = 0, y = 0]) => stereo70ToWgs84([600_000 + x, 330_000 + y]));
  return { type: 'Polygon' as const, coordinates: [[...ring, ring[0] ?? []]] };
}

describe('the shape check', () => {
  it.each<[string, Position[]]>([
    [
      'a triangle',
      [
        [0, 0],
        [100, 0],
        [0, 100],
      ],
    ],
    [
      'a square',
      [
        [0, 0],
        [100, 0],
        [100, 100],
        [0, 100],
      ],
    ],
    [
      'a square with a point twice in a row',
      [
        [0, 0],
        [100, 0],
        [100, 0],
        [100, 100],
        [0, 100],
      ],
    ],
    [
      'a square with a point 0,5 mm from its neighbour',
      [
        [0, 0],
        [100, 0],
        [100, HALF_MM],
        [100, 100],
        [0, 100],
      ],
    ],
    [
      'a square whose last point is 0,5 mm from the first',
      [
        [0, 0],
        [100, 0],
        [100, 100],
        [0, 100],
        [0, HALF_MM],
      ],
    ],
    [
      'a square with a point in the middle of a side',
      [
        [0, 0],
        [50, 0],
        [100, 0],
        [100, 100],
        [0, 100],
      ],
    ],
    [
      'a boundary with an inward corner',
      [
        [0, 0],
        [100, 0],
        [50, 50],
        [100, 100],
        [0, 100],
      ],
    ],
  ])('accepts %s', (_case, points) => {
    expect(shapeProblem(boundary(points))).toBeNull();
  });

  it.each<[string, Position[]]>([
    [
      'a triangle with two points 0,5 mm apart',
      [
        [0, 0],
        [100, 0],
        [100, HALF_MM],
      ],
    ],
    [
      'a triangle whose last point is 0,5 mm from the first',
      [
        [0, 0],
        [100, 0],
        [0, HALF_MM],
      ],
    ],
  ])('finds too few points in %s', (_case, points) => {
    expect(shapeProblem(boundary(points))).toBe('tooFewPoints');
  });

  it('counts points 2 mm apart as two, so only the area is missing', () => {
    expect(
      shapeProblem(
        boundary([
          [0, 0],
          [100, 0],
          [100, TWO_MM],
        ]),
      ),
    ).toBe('noArea');
  });

  it.each<[string, Position[]]>([
    [
      'a side that crosses another one',
      [
        [0, 0],
        [100, 0],
        [20, 100],
        [80, 100],
      ],
    ],
    // The two halves of this "8" cancel each other, so its area is zero too.
    [
      'a symmetric "8"',
      [
        [0, 0],
        [100, 100],
        [100, 0],
        [0, 100],
      ],
    ],
  ])('finds a crossing in %s', (_case, points) => {
    expect(shapeProblem(boundary(points))).toBe('crossing');
  });

  it.each<[string, Position[]]>([
    [
      'three different points on one line',
      [
        [0, 0],
        [100, 0],
        [40, 0],
      ],
    ],
    [
      'an area that rounds to 0,00 ha',
      [
        [0, 0],
        [9, 0],
        [0, 9],
      ],
    ],
  ])('finds no area in %s', (_case, points) => {
    expect(shapeProblem(boundary(points))).toBe('noArea');
  });

  it('accepts the smallest area that rounds to 0,01 ha', () => {
    expect(
      shapeProblem(
        boundary([
          [0, 0],
          [10.1, 0],
          [0, 10.1],
        ]),
      ),
    ).toBeNull();
  });
});

describe('the polygon that can be edited', () => {
  const outer = boundary([
    [0, 0],
    [100, 0],
    [100, 100],
    [0, 100],
  ]).coordinates;
  const second = boundary([
    [200, 0],
    [300, 0],
    [300, 100],
  ]).coordinates;
  const withHole = [
    ...outer,
    ...boundary([
      [20, 20],
      [40, 20],
      [40, 40],
    ]).coordinates,
  ];

  it.each<[string, AreaGeometry]>([
    ['a polygon', { type: 'Polygon', coordinates: outer }],
    ['the only part of a multi-polygon', { type: 'MultiPolygon', coordinates: [outer] }],
  ])('is %s', (_case, geometry) => {
    expect(editablePolygon(geometry)).toEqual({ type: 'Polygon', coordinates: outer });
  });

  it.each<[string, AreaGeometry]>([
    ['two parts', { type: 'MultiPolygon', coordinates: [outer, second] }],
    ['a hole', { type: 'Polygon', coordinates: withHole }],
    ['one part with a hole', { type: 'MultiPolygon', coordinates: [withHole] }],
  ])('does not exist for %s', (_case, geometry) => {
    expect(editablePolygon(geometry)).toBeNull();
  });

  it.each<[string, Position[]]>([
    [
      'a point twice in a row',
      [
        [0, 0],
        [100, 0],
        [100, 0],
        [100, 100],
        [0, 100],
      ],
    ],
    [
      'a last point 0,5 mm from the first',
      [
        [0, 0],
        [100, 0],
        [100, 100],
        [0, 100],
        [0, HALF_MM],
      ],
    ],
  ])('has %s only once, and the other coordinates unchanged', (_case, points) => {
    expect(editablePolygon(boundary(points))).toEqual({ type: 'Polygon', coordinates: outer });
  });

  it('keeps a boundary with too few points as it is, so that the editor can say why', () => {
    const tooFew = boundary([
      [0, 0],
      [100, 0],
      [100, HALF_MM],
    ]);
    expect(editablePolygon(tooFew)).toEqual(tooFew);
  });
});
