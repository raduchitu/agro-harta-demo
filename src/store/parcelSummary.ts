import { coverageStatus } from '@/domain/coverage';
import { currentCrop, effectiveGeometry } from '@/domain/parcel';
import type { County, CoverageStatus, CropType, IsoDate, Parcel } from '@/domain/types';
import { areaHa } from '@/gis/area';
import type { ScopedData } from './scope';

/** What the parcel table and the right panel show for one parcel. */
export interface ParcelSummary {
  id: string;
  number: string;
  owner: string;
  roCode: string;
  county: County;
  locality: string;
  areaHa: number;
  /** `null` when the parcel has no crop record. */
  crop: CropType | null;
  status: CoverageStatus;
}

/** Calculates the values that a parcel does not store: owner, area, crop and status (AD-7, AD-8). */
export function summarizeParcel(
  parcel: Parcel,
  { companies, farmers, roIdentifiers, crops, policies }: ScopedData,
  today: IsoDate,
): ParcelSummary {
  const ro = roIdentifiers.find(({ id }) => id === parcel.roIdentifierId);
  const owners = ro?.owner.kind === 'company' ? companies : farmers;
  const area = areaHa(effectiveGeometry(parcel));
  const policy = policies.find(({ parcelId }) => parcelId === parcel.id);
  return {
    id: parcel.id,
    number: parcel.number,
    owner: owners.find(({ id }) => id === ro?.owner.id)?.name ?? '',
    roCode: ro?.code ?? '',
    county: parcel.county,
    locality: parcel.locality,
    areaHa: area,
    crop: currentCrop(crops, parcel.id)?.type ?? null,
    status: coverageStatus(policy, area, today),
  };
}
