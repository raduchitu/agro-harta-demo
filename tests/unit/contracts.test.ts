/** Compile checks of the contracts that later epics use. `npm run typecheck` verifies them. */
import { expect, it } from 'vitest';
import type { ImportParcel } from '@/store';

const parsed = {
  geometry: { type: 'Polygon', coordinates: [] },
  attributes: {},
  county: 'Brăila',
  locality: 'Comuna Test',
} as const satisfies Partial<ImportParcel>;

it('an import carries the number of each parcel and an optional crop', () => {
  const crop = { type: 'twoRowBarley', seasonYear: 2026, cultivatedAreaHa: 12.34 } as const;
  const withCrop: ImportParcel = { ...parsed, number: '7', crop };
  const withoutCrop: ImportParcel = { ...parsed, number: '8', crop: null };
  // @ts-expect-error -- the number is required.
  const withoutNumber: ImportParcel = { ...parsed, crop: null };

  expect(withCrop.crop).toEqual(crop);
  expect(withoutCrop.crop).toBeNull();
  expect(withoutNumber).not.toHaveProperty('number');
});
