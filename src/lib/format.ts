import type { IsoDate, IsoDateTime } from '@/domain/types';

/** Shown in place of a missing value. */
export const NO_VALUE = '–';

const HECTARES = new Intl.NumberFormat('ro-RO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Two decimals in the Romanian style, without the unit: `30,90`. */
export function formatHectares(areaHa: number): string {
  return HECTARES.format(areaHa);
}

const DAY = { day: '2-digit', month: '2-digit', year: 'numeric' } as const;
// A calendar date is parsed as midnight UTC, so it is shown in UTC to keep the same day.
const DATE = new Intl.DateTimeFormat('ro-RO', { ...DAY, timeZone: 'UTC' });
const DATE_TIME = new Intl.DateTimeFormat('ro-RO', { ...DAY, hour: '2-digit', minute: '2-digit' });

/** `15.03.2026` */
export function formatDate(date: IsoDate): string {
  return DATE.format(new Date(date));
}

/** `15.03.2026, 14:05`, in the user's time zone. */
export function formatDateTime(timestamp: IsoDateTime): string {
  return DATE_TIME.format(new Date(timestamp));
}

/** Digits, then at most one comma or point with more digits: `30,90`, `30.90`. */
const PLAIN = /^\d+(?:[.,]\d+)?$/;
/** A point before each group of three digits, then an optional decimal comma: `5.000,23`. */
const WITH_THOUSANDS = /^[1-9]\d{0,2}(?:\.\d{3})+(?:,\d+)?$/;

/**
 * Reads a number typed by the user in the Romanian style. `5.000,23` is 5000.23 and `5.000` is
 * 5000. A point that cannot separate thousands is a decimal mark, so `30.90` is 30.9. Returns
 * `null` for anything else, such as empty text or a sign.
 *
 * To fill a field, use `formatHectares`, not `String(value)`: the text `12.345` is read as 12345.
 */
export function parseDecimal(text: string): number | null {
  const trimmed = text.trim();
  if (WITH_THOUSANDS.test(trimmed)) {
    return Number(trimmed.replaceAll('.', '').replace(',', '.'));
  }
  return PLAIN.test(trimmed) ? Number(trimmed.replace(',', '.')) : null;
}
