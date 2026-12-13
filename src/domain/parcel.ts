import type { AreaGeometry, Crop, Parcel } from './types';

/** The boundary every screen shows and measures (AD-8). */
export function effectiveGeometry(parcel: Parcel): AreaGeometry {
  return parcel.geometryModified ?? parcel.geometryOriginal;
}

/** The crop of the latest season recorded for a parcel. */
export function currentCrop(crops: readonly Crop[], parcelId: string): Crop | undefined {
  return crops
    .filter((crop) => crop.parcelId === parcelId)
    .reduce<Crop | undefined>(
      (latest, crop) => (!latest || crop.seasonYear > latest.seasonYear ? crop : latest),
      undefined,
    );
}
