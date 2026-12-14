import { bbox } from '@turf/bbox';
import { geometryCollection } from '@turf/helpers';
import type { AreaGeometry } from '@/domain/types';
import type { Bounds } from './adapter';

/**
 * Leaves the surroundings of a parcel visible. In Romania this is 6.4 to 6.9 metres per pixel, so
 * the scale bar reads "500 m" on a map of any size.
 */
const PARCEL_MAX_ZOOM = 13;
/** A parcel with a shorter longest side is hard to see at that zoom: less than about 45 pixels. */
const SMALL_PARCEL_M = 300;
/** Free space on each side of a small parcel. With the fit padding, it takes half of the map. */
const SMALL_PARCEL_MARGIN = 1 / 3;
/** Along a meridian. Exact enough to tell a small parcel. */
const METRES_PER_DEGREE = 111_320;

function boxAround(geometries: AreaGeometry[]): Bounds {
  const [west, south, east, north] = bbox(geometryCollection(geometries));
  return [west, south, east, north];
}

/** The box around all geometries, or `null` when there are none. */
export function boundsOf(geometries: AreaGeometry[]): Bounds | null {
  return geometries.length === 0 ? null : boxAround(geometries);
}

/** The arguments of `MapAdapter.fitBounds` that show one parcel. */
export interface ParcelView {
  bounds: Bounds;
  maxZoom?: number;
}

/** Shows a parcel at a fixed scale, and a very small one larger. */
export function parcelView(geometry: AreaGeometry): ParcelView {
  const bounds = boxAround([geometry]);
  const [west, south, east, north] = bounds;
  const width = east - west;
  const height = north - south;
  // A degree of longitude is shorter than one of latitude.
  const longitudeScale = Math.cos((((south + north) / 2) * Math.PI) / 180);
  const longerSideM = Math.max(width * longitudeScale, height) * METRES_PER_DEGREE;
  if (longerSideM >= SMALL_PARCEL_M) return { bounds, maxZoom: PARCEL_MAX_ZOOM };

  const marginX = width * SMALL_PARCEL_MARGIN;
  const marginY = height * SMALL_PARCEL_MARGIN;
  return { bounds: [west - marginX, south - marginY, east + marginX, north + marginY] };
}
