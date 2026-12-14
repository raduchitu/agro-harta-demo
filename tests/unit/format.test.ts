import { expect, it } from 'vitest';
import { formatHectares } from '@/lib/format';

it.each([
  [30.9, '30,90'],
  [0, '0,00'],
  [9.876, '9,88'],
  [1234.5, '1.234,50'],
])('hectares %d are shown as %s', (value, expected) => {
  expect(formatHectares(value)).toBe(expected);
});
