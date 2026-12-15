import type { CoverageStatus, InsurancePolicy, IsoDate } from './types';

/** A policy that ends this soon needs attention. */
export const EXPIRY_WARNING_DAYS = 30;
/** Below this share of the parcel area, the parcel counts as partially insured. */
export const FULL_COVERAGE_RATIO = 0.95;

const MS_PER_DAY = 86_400_000;

function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / MS_PER_DAY);
}

/** Where today lies in the term of a policy. The first and last day belong to the term. */
export type PolicyTerm = 'notStarted' | 'active' | 'endsSoon' | 'expired';

export function policyTerm(
  { startsOn, endsOn }: Pick<InsurancePolicy, 'startsOn' | 'endsOn'>,
  today: IsoDate,
): PolicyTerm {
  if (endsOn < today) return 'expired';
  if (startsOn > today) return 'notStarted';
  return daysBetween(today, endsOn) <= EXPIRY_WARNING_DAYS ? 'endsSoon' : 'active';
}

/** The only source of a parcel's coverage status (AD-7). */
export function coverageStatus(
  policy: InsurancePolicy | undefined,
  parcelAreaHa: number,
  today: IsoDate,
): CoverageStatus {
  if (!policy) return 'uninsured';
  const term = policyTerm(policy, today);
  if (term === 'expired') return 'uninsured';
  const partial = policy.insuredAreaHa < parcelAreaHa * FULL_COVERAGE_RATIO;
  return term !== 'active' || partial ? 'attention' : 'insured';
}
