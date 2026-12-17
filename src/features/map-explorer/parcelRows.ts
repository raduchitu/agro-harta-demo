/** Filter and order of the parcel table, without React. */
import type { CropType } from '@/domain/types';
import { matchesSharedFilters } from '@/lib/parcelFigures';
import type { ParcelFilters, ParcelSummary } from '@/store';

/** A parcel with the names that the table shows and sorts by. */
export interface ParcelRow extends ParcelSummary {
  cropName: string;
  statusName: string;
}

export type ParcelColumn = Exclude<
  keyof ParcelRow,
  'id' | 'insuredAreaHa' | 'crop' | 'status' | 'provider'
>;

/**
 * What the table's "clear" and a reveal reset: every filter that the table follows. The insurance
 * filter belongs to the insurance screen and the dashboard, so it stays (E05-REQ-18).
 */
export const NO_TABLE_FILTERS: Omit<ParcelFilters, 'insurance'> = {
  search: '',
  county: null,
  crop: null,
  provider: null,
  status: null,
};

/** Romanian alphabet, and "9" before "10". */
const COLLATOR = new Intl.Collator('ro', { numeric: true });

/** Lower case without diacritics, so that "stefan" finds "Ștefan". */
function searchable(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/**
 * The rows that contain the search text and match every filter of the table. The insurance filter
 * belongs to the insurance screen and does not narrow the table.
 */
export function filterRows(rows: ParcelRow[], filters: ParcelFilters): ParcelRow[] {
  const { search, status } = filters;
  const text = searchable(search.trim());
  return rows.filter(
    (row) =>
      [row.number, row.owner, row.roCode, row.locality].some((value) =>
        searchable(value).includes(text),
      ) &&
      matchesSharedFilters(row, filters) &&
      (status === null || row.status === status),
  );
}

/** The crops of the rows, and the active one: without it, the list would show "all" instead. */
export function listedCrops(rows: ParcelRow[], active: CropType | null): CropType[] {
  return [...new Set([...rows.flatMap(({ crop }) => crop ?? []), ...(active ? [active] : [])])];
}

/** The providers of the rows, and the active one, as for the crops. */
export function listedProviders(rows: ParcelRow[], active: string | null): string[] {
  return [
    ...new Set([...rows.flatMap(({ provider }) => provider ?? []), ...(active ? [active] : [])]),
  ];
}

export function compareText(a: string, b: string): number {
  return COLLATOR.compare(a, b);
}

/** Ascending order of one column. */
export function compareRows(a: ParcelRow, b: ParcelRow, column: ParcelColumn): number {
  return column === 'areaHa' ? a.areaHa - b.areaHa : compareText(a[column], b[column]);
}
