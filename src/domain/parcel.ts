import type { AreaGeometry, Crop, Parcel } from './types';

/** The boundary every screen shows and measures (AD-8). */
export function effectiveGeometry(parcel: Parcel): AreaGeometry {
  return parcel.geometryModified ?? parcel.geometryOriginal;
}

/** The second crop of the latest season recorded for a parcel, or its main crop. */
export function currentCrop(crops: readonly Crop[], parcelId: string): Crop | undefined {
  const ofParcel = crops.filter((crop) => crop.parcelId === parcelId);
  const latestSeason = Math.max(...ofParcel.map((crop) => crop.seasonYear));
  const ofLatestSeason = ofParcel.filter((crop) => crop.seasonYear === latestSeason);
  return ofLatestSeason.find((crop) => crop.kind === 'second') ?? ofLatestSeason[0];
}

const toHundredths = (areaHa: number): number => Math.round(areaHa * 100);

/**
 * Whether a cultivated or insured area is too large for its parcel. Both are first rounded to two
 * decimals, because declared areas are rounded (AD-8).
 */
export function exceedsArea(areaHa: number, parcelAreaHa: number): boolean {
  return toHundredths(areaHa) > toHundredths(parcelAreaHa);
}
