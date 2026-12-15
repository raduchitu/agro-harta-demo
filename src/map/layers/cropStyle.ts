import { CROP_TYPES, type CropType } from '@/domain/types';
import type { LegendItem, PolygonStyle } from '../adapter';

/**
 * Chosen to differ from each other on every base map, and from the parcel outline, the highlight and
 * the blocks. Not from the insurance colours: rapeseed and alfalfa are green, sunflower is red-brown.
 */
const CROP_FILL: Record<CropType, string> = {
  wheat: '#fffbd1',
  corn: '#1746e0',
  sunflower: '#7a1f08',
  rapeseed: '#86e64a',
  barley: '#ffb0ea',
  soybean: '#a478ff',
  alfalfa: '#0f5a1c',
  twoRowBarley: '#7d149c',
  fodder: '#6cb39c',
  uncultivated: '#a56a55',
};
const NO_CROP_FILL = '#0a0a0a';

/** Magenta: visible on every base map, and unlike the block and insurance colours. */
export const PARCEL_OUTLINE = { stroke: '#f21bd8', strokeWidth: 1.5 };

/** The style of a parcel with this current crop, or without any crop. */
export function parcelStyle(crop: CropType | undefined): PolygonStyle {
  return {
    fill: crop ? CROP_FILL[crop] : NO_CROP_FILL,
    // Strong enough to tell the crops apart on satellite images, which still show through.
    fillOpacity: 0.75,
    ...PARCEL_OUTLINE,
  };
}

/** One entry per crop in use, in a fixed order; parcels without a crop come last. */
export function cropLegend(currentCrops: (CropType | undefined)[]): LegendItem[] {
  const entries: LegendItem[] = CROP_TYPES.filter((type) => currentCrops.includes(type)).map(
    (type) => ({ label: `common:crop.${type}`, style: parcelStyle(type) }),
  );
  return currentCrops.includes(undefined)
    ? [...entries, { label: 'parcelDetails:noCrop', style: parcelStyle(undefined) }]
    : entries;
}
