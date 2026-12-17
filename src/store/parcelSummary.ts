import { coverageStatus } from '@/domain/coverage';
import { currentCrop, effectiveGeometry } from '@/domain/parcel';
import type {
  County,
  CoverageStatus,
  CropType,
  InsurancePolicy,
  IsoDate,
  Parcel,
} from '@/domain/types';
import { areaHa } from '@/gis/area';
import type { ScopedData } from './scope';

/** What the parcel table, the right panel, the dashboard and the insurance screen show. */
export interface ParcelSummary {
  id: string;
  number: string;
  owner: string;
  roCode: string;
  county: County;
  locality: string;
  areaHa: number;
  /** The part of `areaHa` that a policy in force today insures. */
  insuredAreaHa: number;
  /** `null` when the parcel has no crop record. */
  crop: CropType | null;
  status: CoverageStatus;
  /** The provider of the parcel's policy, in force or expired. `null` without a policy. */
  provider: string | null;
}

/**
 * Hectares of a parcel that its policy insures today. The first and last day of the policy count.
 * Not the same question as `coverageStatus`: "attention" holds policies that count in full, in
 * part, and not at all.
 */
export function insuredArea(
  policy: InsurancePolicy | undefined,
  parcelAreaHa: number,
  today: IsoDate,
): number {
  if (!policy || policy.startsOn > today || policy.endsOn < today) return 0;
  // A policy can exceed its parcel, after a boundary edit or because its area was rounded up.
  return Math.min(policy.insuredAreaHa, parcelAreaHa);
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
    insuredAreaHa: insuredArea(policy, area, today),
    crop: currentCrop(crops, parcel.id)?.type ?? null,
    status: coverageStatus(policy, area, today),
    provider: policy?.provider ?? null,
  };
}
