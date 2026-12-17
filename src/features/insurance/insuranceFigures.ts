/** Figures, rows, filter lists and client lists of the insurance screen, without React. */
import type { Company, County, CropType, InsurancePolicy } from '@/domain/types';
import { coverageFigures, isInsured, type CoverageFilters } from '@/lib/parcelFigures';
import type { ClientFilter, ParcelSummary, ScopedData } from '@/store';

/** The six figures of spec section 5.3. Hectares unrounded. */
export interface InsuranceFigures {
  totalHa: number;
  insuredHa: number;
  uninsuredHa: number;
  /** Insured hectares in percent of the total, unrounded. 0 without area. */
  insuredPercent: number;
  insuredParcels: number;
  uninsuredParcels: number;
}

/** A parcel of the table with its policy, in force or expired. */
export interface InsuranceRow extends ParcelSummary {
  /** `null` when the parcel has no policy: its policy cells stay empty. */
  policy: InsurancePolicy | null;
}

/** The values that the filter lists offer. */
export interface FilterOptions {
  counties: County[];
  crops: CropType[];
  providers: string[];
}

/** The client that each list shows. `null` shows "all". */
export interface ShownClients {
  holdingId: string | null;
  companyId: string | null;
  farmerId: string | null;
}

export type ClientListKind = 'holding' | 'company' | 'farmer';

/** Romanian alphabet, and "9" before "10". */
const COLLATOR = new Intl.Collator('ro', { numeric: true });

export function compareText(a: string, b: string): number {
  return COLLATOR.compare(a, b);
}

const PERCENT = new Intl.NumberFormat('ro-RO', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** One decimal in the Romanian style, without the sign: `62,5`. */
export function formatPercent(percent: number): string {
  return PERCENT.format(percent);
}

export function insuranceFigures(summaries: ParcelSummary[]): InsuranceFigures {
  const { insuredHa, uninsuredHa } = coverageFigures(summaries);
  const totalHa = insuredHa + uninsuredHa;
  const insuredParcels = summaries.filter(isInsured).length;
  return {
    totalHa,
    insuredHa,
    uninsuredHa,
    insuredPercent: totalHa > 0 ? (insuredHa / totalHa) * 100 : 0,
    insuredParcels,
    uninsuredParcels: summaries.length - insuredParcels,
  };
}

/** One row per parcel, in the order of the parcel numbers. */
export function insuranceRows(
  summaries: ParcelSummary[],
  policies: InsurancePolicy[],
): InsuranceRow[] {
  return summaries
    .map((summary) => ({
      ...summary,
      policy: policies.find(({ parcelId }) => parcelId === summary.id) ?? null,
    }))
    .sort((a, b) => compareText(a.number, b.number));
}

/** Each value once, with the active one: without it, its list would show "all" instead. */
function listed<T extends string>(values: (T | null)[], active: T | null): T[] {
  return [...new Set([...values, active].filter((value) => value !== null))];
}

/**
 * The counties, crops and providers of these parcels, and the active filters. Counties and
 * providers in alphabetical order; the screen sorts the crops by their names.
 */
export function filterOptions(summaries: ParcelSummary[], filters: CoverageFilters): FilterOptions {
  return {
    counties: listed(
      summaries.map(({ county }) => county),
      filters.county,
    ).sort(compareText),
    crops: listed(
      summaries.map(({ crop }) => crop),
      filters.crop,
    ),
    providers: listed(
      summaries.map(({ provider }) => provider),
      filters.provider,
    ).sort(compareText),
  };
}

/**
 * The client choice of the tree, as the three lists show it. A chosen APIA code shows its owner, and
 * a chosen company its holding.
 */
export function shownClients(
  filter: ClientFilter | null,
  { companies, roIdentifiers }: Pick<ScopedData, 'companies' | 'roIdentifiers'>,
): ShownClients {
  const owner =
    filter?.kind === 'roIdentifier'
      ? roIdentifiers.find(({ id }) => id === filter.id)?.owner
      : filter;
  const companyId = owner?.kind === 'company' ? owner.id : null;
  const farmerId = owner?.kind === 'farmer' ? owner.id : null;
  const holdingId =
    filter?.kind === 'holding'
      ? filter.id
      : (companies.find(({ id }) => id === companyId)?.holdingId ?? null);
  return { holdingId, companyId, farmerId };
}

/** The companies of the shown holding, or all of them. */
export function listedCompanies(companies: Company[], holdingId: string | null): Company[] {
  return holdingId === null
    ? companies
    : companies.filter((company) => company.holdingId === holdingId);
}

/**
 * The client choice after a change in one list. "All" in the company list falls back to the shown
 * holding; "all" in another list clears the choice.
 */
export function chosenClient(
  kind: ClientListKind,
  id: string | null,
  shown: ShownClients,
): ClientFilter | null {
  if (id !== null) return { kind, id };
  return kind === 'company' && shown.holdingId !== null
    ? { kind: 'holding', id: shown.holdingId }
    : null;
}
