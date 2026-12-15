import { expect, it } from 'vitest';
import { formatDate, formatDateTime, formatHectares, parseDecimal } from '@/lib/format';

it.each([
  [30.9, '30,90'],
  [0, '0,00'],
  [9.876, '9,88'],
  [1234.5, '1.234,50'],
])('hectares %d are shown as %s', (value, expected) => {
  expect(formatHectares(value)).toBe(expected);
});

it('a date is shown as day, month and year', () => {
  expect(formatDate('2026-03-15')).toBe('15.03.2026');
});

it('a timestamp is shown with the time in the time zone of the user', () => {
  // Built from local parts, so that the test passes in every time zone.
  const timestamp = new Date(2026, 2, 15, 14, 5).toISOString();
  expect(formatDateTime(timestamp)).toBe('15.03.2026, 14:05');
});

it.each([
  ['30,90', 30.9],
  ['30.90', 30.9],
  [' 12 ', 12],
  // A point before groups of three digits separates thousands, as Romanian users write them.
  ['5.000,23', 5000.23],
  ['1.294,71', 1294.71],
  ['5.000', 5000],
  ['1.294.000', 1_294_000],
  // These points cannot separate thousands, so they are decimal marks.
  ['0.125', 0.125],
  ['5000.23', 5000.23],
  ['1234.567', 1234.567],
  ['', null],
  ['abc', null],
  ['-5', null],
  ['30,', null],
  ['1e3', null],
  ['5.00,23', null],
  ['5,000.23', null],
])('the decimal input "%s" is read as %s', (text, expected) => {
  expect(parseDecimal(text)).toBe(expected);
});

it.each([0, 0.13, 30.9, 999.99, 1294.71, 1_234_567.89])(
  'a field filled with formatHectares(%d) is read as the same number',
  (value) => {
    expect(parseDecimal(formatHectares(value))).toBe(value);
  },
);
