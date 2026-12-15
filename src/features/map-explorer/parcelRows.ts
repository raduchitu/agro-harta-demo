/** Filter and order of the parcel table, without React. */
import type { CropType } from '@/domain/types';
import type { ParcelFilters, ParcelSummary } from '@/store';

/** A parcel with the names that the table shows and sorts by. */
export interface ParcelRow extends ParcelSummary {
  cropName: string;
  statusName: string;
}

export type ParcelColumn = Exclude<keyof ParcelRow, 'id' | 'insuredAreaHa' | 'crop' | 'status'>;

/** Romanian alphabet, and "9" before "10". */
const COLLATOR = new Intl.Collator('ro', { numeric: true });

/** Lower case without diacritics, so that "stefan" finds "Ștefan". */
function searchable(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/** The rows that contain the search text and match every chosen filter. */
export function filterRows(
  rows: ParcelRow[],
  { search, county, crop, status }: ParcelFilters,
): ParcelRow[] {
  const text = searchable(search.trim());
  return rows.filter(
    (row) =>
      [row.number, row.owner, row.roCode, row.locality].some((value) =>
        searchable(value).includes(text),
      ) &&
      (county === null || row.county === county) &&
      (crop === null || row.crop === crop) &&
      (status === null || row.status === status),
  );
}

/** The crops of the rows, and the active one: without it, the list would show "all" instead. */
export function listedCrops(rows: ParcelRow[], active: CropType | null): CropType[] {
  return [...new Set([...rows.flatMap(({ crop }) => crop ?? []), ...(active ? [active] : [])])];
}

export function compareText(a: string, b: string): number {
  return COLLATOR.compare(a, b);
}

/** Ascending order of one column. */
export function compareRows(a: ParcelRow, b: ParcelRow, column: ParcelColumn): number {
  return column === 'areaHa' ? a.areaHa - b.areaHa : compareText(a[column], b[column]);
}
