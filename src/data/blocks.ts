/**
 * Physical blocks and the parcels cut from them.
 *
 * Shapes are built in the Stereo 70 plane, in metres, because the sample SHP files need that
 * system anyway. Blocks are convex, so a parcel interpolated between a block's corners always
 * lies inside the block.
 */
import type { Polygon, Position } from 'geojson';
import type { County } from '@/domain/types';
import { stereo70ToWgs84, wgs84ToStereo70 } from '@/gis/projection';
import type { Random } from './random';

/** Corners in metres, counter-clockwise from the south-west. */
export type Quad = [Position, Position, Position, Position];

export interface BlockShape {
  id: string;
  locality: string;
  county: County;
  quad: Quad;
}

interface BlockSite {
  id: string;
  locality: string;
  county: County;
  /** Approximate centre, `[longitude, latitude]`, on farmland near the locality. */
  centre: Position;
}

export const BLOCK_SITES: readonly BlockSite[] = [
  { id: 'IF-0001', locality: 'Moara Vlăsiei', county: 'Ilfov', centre: [26.295, 44.615] },
  { id: 'IF-0002', locality: 'Nuci', county: 'Ilfov', centre: [26.355, 44.718] },
  { id: 'IF-0003', locality: 'Grădiștea', county: 'Ilfov', centre: [26.33, 44.64] },
  { id: 'CL-0001', locality: 'Dragalina', county: 'Călărași', centre: [27.4, 44.46] },
  { id: 'CL-0002', locality: 'Lehliu-Gară', county: 'Călărași', centre: [26.865, 44.405] },
  { id: 'CL-0003', locality: 'Ștefan Vodă', county: 'Călărași', centre: [27.34, 44.32] },
  { id: 'CL-0004', locality: 'Cuza Vodă', county: 'Călărași', centre: [27.2, 44.31] },
  { id: 'IL-0001', locality: 'Amara', county: 'Ialomița', centre: [27.28, 44.65] },
  { id: 'IL-0002', locality: 'Slobozia', county: 'Ialomița', centre: [27.42, 44.52] },
  { id: 'IL-0003', locality: 'Grivița', county: 'Ialomița', centre: [27.27, 44.71] },
  { id: 'IL-0004', locality: 'Căzănești', county: 'Ialomița', centre: [27.03, 44.65] },
  { id: 'TR-0001', locality: 'Alexandria', county: 'Teleorman', centre: [25.4, 43.98] },
  { id: 'TR-0002', locality: 'Roșiori de Vede', county: 'Teleorman', centre: [25.03, 44.07] },
  { id: 'TR-0003', locality: 'Videle', county: 'Teleorman', centre: [25.575, 44.22] },
  { id: 'TR-0004', locality: 'Drăgănești-Vlașca', county: 'Teleorman', centre: [25.63, 44.08] },
  { id: 'CT-0001', locality: 'Cobadin', county: 'Constanța', centre: [28.25, 44.04] },
  { id: 'CT-0002', locality: 'Medgidia', county: 'Constanța', centre: [28.2, 44.31] },
  { id: 'CT-0003', locality: 'Topraisar', county: 'Constanța', centre: [28.5, 44.02] },
];

const BLOCK_WIDTH_M = { min: 1100, max: 1600 };
const BLOCK_HEIGHT_M = { min: 700, max: 1100 };
const CORNER_JITTER_M = 60;
/** Share of a block's width left free at each edge and between parcels, as field roads. */
const ROAD_MARGIN = 0.02;

export function buildBlocks(random: Random): BlockShape[] {
  return BLOCK_SITES.map(({ centre, ...site }) => {
    const [x = 0, y = 0] = wgs84ToStereo70(centre);
    const halfWidth = random.between(BLOCK_WIDTH_M.min, BLOCK_WIDTH_M.max) / 2;
    const halfHeight = random.between(BLOCK_HEIGHT_M.min, BLOCK_HEIGHT_M.max) / 2;
    const jitter = (): number => random.between(-CORNER_JITTER_M, CORNER_JITTER_M);
    const corner = (signX: number, signY: number): Position => [
      x + signX * halfWidth + jitter(),
      y + signY * halfHeight + jitter(),
    ];
    return { ...site, quad: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)] };
  });
}

/** Cuts a block into `count` side-by-side strips, the usual field shape in the region. */
export function splitBlock(block: BlockShape, count: number): Quad[] {
  return Array.from({ length: count }, (_, index): Quad => {
    const left = index / count + ROAD_MARGIN / 2;
    const right = (index + 1) / count - ROAD_MARGIN / 2;
    const [bottom, top] = [ROAD_MARGIN, 1 - ROAD_MARGIN];
    return [
      pointInQuad(block.quad, left, bottom),
      pointInQuad(block.quad, right, bottom),
      pointInQuad(block.quad, right, top),
      pointInQuad(block.quad, left, top),
    ];
  });
}

/** Bilinear interpolation; `u` runs west to east, `v` south to north, both 0 to 1. */
function pointInQuad([sw, se, ne, nw]: Quad, u: number, v: number): Position {
  const mix = (axis: 0 | 1): number =>
    (sw[axis] ?? 0) * (1 - u) * (1 - v) +
    (se[axis] ?? 0) * u * (1 - v) +
    (ne[axis] ?? 0) * u * v +
    (nw[axis] ?? 0) * (1 - u) * v;
  return [mix(0), mix(1)];
}

export function quadToPolygon([sw, se, ne, nw]: Quad): Polygon {
  return { type: 'Polygon', coordinates: [[sw, se, ne, nw, sw].map(stereo70ToWgs84)] };
}
