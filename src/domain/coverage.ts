import type { CoverageStatus, InsurancePolicy, IsoDate } from './types';

/** A policy that ends this soon needs attention. */
export const EXPIRY_WARNING_DAYS = 30;
/** Below this share of the parcel area, the parcel counts as partially insured. */
export const FULL_COVERAGE_RATIO = 0.95;

const MS_PER_DAY = 86_400_000;

function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / MS_PER_DAY);
}

/** The only source of a parcel's coverage status (AD-7). */
export function coverageStatus(
  policy: InsurancePolicy | undefined,
  parcelAreaHa: number,
  today: IsoDate,
): CoverageStatus {
  if (!policy || policy.endsOn < today) return 'uninsured';
  const notStarted = policy.startsOn > today;
  const endsSoon = daysBetween(today, policy.endsOn) <= EXPIRY_WARNING_DAYS;
  const partial = policy.insuredAreaHa < parcelAreaHa * FULL_COVERAGE_RATIO;
  return notStarted || endsSoon || partial ? 'attention' : 'insured';
}
