import type { ParcelSummary } from '@/store';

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
