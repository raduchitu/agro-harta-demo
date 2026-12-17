/**
 * Rules that the parcel table, the dashboard and the insurance screen share, so that the same
 * filters give the same parcels and figures on each of them. Features cannot import each other
 * (AD-11), so they live here. Owned by epic 5.
 */
import type { ParcelFilters, ParcelSummary } from '@/store';

/** Unrounded hectares. Together they are the total area of the parcels. */
export interface CoverageFigures {
  insuredHa: number;
  uninsuredHa: number;
}

/** Adds up the insured and uninsured area of these parcels. */
export function coverageFigures(parcels: ParcelSummary[]): CoverageFigures {
  let insuredHa = 0;
  let uninsuredHa = 0;
  for (const { areaHa, insuredAreaHa } of parcels) {
    insuredHa += insuredAreaHa;
    uninsuredHa += areaHa - insuredAreaHa;
  }
  return { insuredHa, uninsuredHa };
}

/**
 * Whether a policy insures part of the parcel today. Not the coverage status: a parcel at
 * "attention" can be insured or not (AD-7).
 */
export function isInsured(summary: ParcelSummary): boolean {
  return summary.insuredAreaHa > 0;
}

/** The filters that the three screens share. */
export type SharedFilters = Pick<ParcelFilters, 'county' | 'crop' | 'provider'>;

/** The filters of the insurance screen and the dashboard. */
export type CoverageFilters = SharedFilters & Pick<ParcelFilters, 'insurance'>;

/** What "Șterge filtrele" on the insurance screen and the dashboard clears, with the client. */
export const NO_COVERAGE_FILTERS: CoverageFilters = {
  county: null,
  crop: null,
  provider: null,
  insurance: null,
};

/** Whether the parcel matches the county, the current crop and the provider of its policy. */
export function matchesSharedFilters(
  summary: ParcelSummary,
  { county, crop, provider }: SharedFilters,
): boolean {
  return (
    (county === null || summary.county === county) &&
    (crop === null || summary.crop === crop) &&
    (provider === null || summary.provider === provider)
  );
}

/** The shared filters, and whether the parcel is insured or uninsured today. */
export function matchesCoverageFilters(summary: ParcelSummary, filters: CoverageFilters): boolean {
  const { insurance } = filters;
  return (
    matchesSharedFilters(summary, filters) &&
    (insurance === null || isInsured(summary) === (insurance === 'insured'))
  );
}
