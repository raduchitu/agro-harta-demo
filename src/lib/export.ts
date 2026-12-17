/** The .xlsx export of the parcel table and the insurance table (E05-REQ-07 to 09, 27). */
import i18next from 'i18next';
import { utils, writeFile } from 'xlsx';
import { EXPIRY_WARNING_DAYS, policyTerm } from '@/domain/coverage';
import type { AttributeValue, InsurancePolicy, IsoDate, Parcel } from '@/domain/types';
import type { ParcelSummary, ScopedData } from '@/store';
import { today as currentDay } from './dates';
import { formatDate } from './format';

/** A cell for SheetJS. A string cell is never read as a formula; `null` leaves the cell empty. */
export type CellValue = { t: 's' | 'n'; v: string | number; z?: string } | null;

/** What the export reads besides the rows: only data of the scoped hooks (INV-1). */
export type ExportData = Pick<ScopedData, 'parcels' | 'policies'>;

const DECIMALS = 2;
const DECIMAL_FORMAT = '0.00';
/** `15.03.2026`. Escaped points: unescaped, a point reads as a decimal point to SheetJS. */
const DATE_FORMAT = 'dd\\.mm\\.yyyy';
const MS_PER_DAY = 86_400_000;
/** Days from 1899-12-30, the day 0 of Excel dates, to 1970-01-01, the day 0 of `Date`. */
const EXCEL_EPOCH_OFFSET_DAYS = 25_569;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_LENGTH = 'YYYY-MM-DD'.length;
/** The 8 policy fields and "Valabilitate". */
const POLICY_COLUMNS = 9;

const text = (value: string): CellValue => ({ t: 's', v: value });

/**
 * Rounded as the table shows it. `toFixed` rounds the exact value, as `Intl.NumberFormat` does;
 * `Math.round(x * 100)` would not always.
 */
const decimal = (value: number): CellValue => ({
  t: 'n',
  v: Number(value.toFixed(DECIMALS)),
  z: DECIMAL_FORMAT,
});

/** A date cell. The day count is taken in UTC, so no time zone shifts the day. */
const date = (day: IsoDate): CellValue => ({
  t: 'n',
  v: Date.parse(day) / MS_PER_DAY + EXCEL_EPOCH_OFFSET_DAYS,
  z: DATE_FORMAT,
});

/** `YYYY-MM-DD` of a real calendar day: `2026-02-31` comes back from `Date` as another day. */
function isCalendarDay(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const time = Date.parse(value);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, ISO_DATE_LENGTH) === value;
}

/**
 * An imported value as the "General" tab reads it. The store does not keep which columns were
 * dates, so a text naming a real day becomes a date cell.
 */
function attributeCell(value: AttributeValue | undefined): CellValue {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value === 'boolean')
    return text(i18next.t(value ? 'parcelDetails:yes' : 'parcelDetails:no'));
  if (typeof value === 'number') return { t: 'n', v: value };
  return isCalendarDay(value) ? date(value) : text(value);
}

function headers(attributeNames: string[]): CellValue[] {
  return [
    i18next.t('mapExplorer:columns.number'),
    i18next.t('mapExplorer:columns.owner'),
    i18next.t('mapExplorer:columns.roCode'),
    i18next.t('mapExplorer:columns.county'),
    i18next.t('mapExplorer:columns.locality'),
    i18next.t('mapExplorer:columns.areaHa'),
    i18next.t('mapExplorer:columns.cropName'),
    i18next.t('mapExplorer:columns.statusName'),
    i18next.t('insurance:overview.columns.policyNumber'),
    i18next.t('insurance:overview.columns.provider'),
    i18next.t('insurance:overview.columns.product'),
    i18next.t('insurance:overview.columns.insuredArea'),
    i18next.t('insurance:overview.columns.insuredCrop'),
    i18next.t('insurance:overview.columns.amount'),
    i18next.t('insurance:overview.columns.startsOn'),
    i18next.t('insurance:overview.columns.endsOn'),
    i18next.t('insurance:policy.term'),
    ...attributeNames,
  ].map(text);
}

/** The 8 fields of the insurance table and the "Valabilitate" of the "Asigurare" tab. */
function policyCells(policy: InsurancePolicy | undefined, today: IsoDate): CellValue[] {
  if (!policy) return Array<CellValue>(POLICY_COLUMNS).fill(null);
  return [
    text(policy.policyNumber),
    text(policy.provider),
    text(policy.product),
    decimal(policy.insuredAreaHa),
    text(i18next.t(`common:crop.${policy.insuredCrop}`)),
    decimal(policy.insuredAmountRon),
    date(policy.startsOn),
    date(policy.endsOn),
    text(
      i18next.t(`insurance:policy.terms.${policyTerm(policy, today)}`, {
        days: EXPIRY_WARNING_DAYS,
      }),
    ),
  ];
}

/**
 * The cells of the file: the demo label, the headers, then one line per row in the given order.
 * The attribute columns are the imported names of the rows, in order of first appearance.
 */
export function exportSheet(
  rows: ParcelSummary[],
  { parcels, policies }: ExportData,
  today: IsoDate,
): CellValue[][] {
  const parcelById = new Map(parcels.map((parcel) => [parcel.id, parcel]));
  const policyByParcel = new Map(policies.map((policy) => [policy.parcelId, policy]));
  const attributesOf = (id: string): Parcel['originalAttributes'] =>
    parcelById.get(id)?.originalAttributes ?? {};
  const attributeNames = [...new Set(rows.flatMap(({ id }) => Object.keys(attributesOf(id))))];

  const lines = rows.map((row) => {
    const attributes = attributesOf(row.id);
    return [
      text(row.number),
      text(row.owner),
      text(row.roCode),
      text(row.county),
      text(row.locality),
      decimal(row.areaHa),
      row.crop ? text(i18next.t(`common:crop.${row.crop}`)) : null,
      text(i18next.t(`common:coverage.${row.status}`)),
      ...policyCells(policyByParcel.get(row.id), today),
      ...attributeNames.map((name) => attributeCell(attributes[name])),
    ];
  });
  return [
    [text(i18next.t('common:export.label', { date: formatDate(today) }))],
    headers(attributeNames),
    ...lines,
  ];
}

/** Downloads the rows as `parcele-demo-<today>.xlsx`. Changes no state. */
export function downloadParcels(rows: ParcelSummary[], data: ExportData): void {
  const today = currentDay();
  const workbook = utils.book_new();
  utils.book_append_sheet(workbook, utils.aoa_to_sheet(exportSheet(rows, data, today)));
  writeFile(workbook, `parcele-demo-${today}.xlsx`);
}
