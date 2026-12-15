import { policyTerm } from '@/domain/coverage';
import { currentCrop, exceedsArea } from '@/domain/parcel';
import type { Crop, InsurancePolicy, IsoDate } from '@/domain/types';

/** Each is `null` when there is no such record, or when it fits the parcel. */
export interface LargerRecords {
  crop: Crop | null;
  policy: InsurancePolicy | null;
}

/**
 * The current crop and the policy of a parcel, if their area is larger than the parcel. Crops of
 * earlier seasons and an expired policy do not count.
 */
export function largerRecords(
  parcel: { id: string; areaHa: number },
  { crops, policies }: { crops: Crop[]; policies: InsurancePolicy[] },
  today: IsoDate,
): LargerRecords {
  const crop = currentCrop(crops, parcel.id);
  const policy = policies.find(({ parcelId }) => parcelId === parcel.id);
  return {
    crop: crop && exceedsArea(crop.cultivatedAreaHa, parcel.areaHa) ? crop : null,
    policy:
      policy &&
      policyTerm(policy, today) !== 'expired' &&
      exceedsArea(policy.insuredAreaHa, parcel.areaHa)
        ? policy
        : null,
  };
}
