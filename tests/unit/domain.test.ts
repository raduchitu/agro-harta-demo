import type { Polygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import { coverageStatus } from '@/domain/coverage';
import { currentCrop, effectiveGeometry } from '@/domain/parcel';
import type { Crop, InsurancePolicy, Parcel } from '@/domain/types';

const today = '2026-06-01';
const policy: InsurancePolicy = {
  id: 'policy-1',
  parcelId: 'parcel-1',
  policyNumber: 'DEMO-1',
  provider: 'Demo',
  product: 'Demo',
  insuredAreaHa: 10,
  insuredCrop: 'wheat',
  insuredAmountRon: 1000,
  startsOn: '2026-01-01',
  endsOn: '2026-12-31',
};

describe('coverageStatus', () => {
  it.each([
    ['no policy', undefined, 'uninsured'],
    ['an active policy for the whole area', policy, 'insured'],
    ['a policy that ended yesterday', { ...policy, endsOn: '2026-05-31' }, 'uninsured'],
    ['a policy that ends today', { ...policy, endsOn: today }, 'attention'],
    ['a policy that ends in 30 days', { ...policy, endsOn: '2026-07-01' }, 'attention'],
    ['a policy that ends in 31 days', { ...policy, endsOn: '2026-07-02' }, 'insured'],
    ['a policy that has not started', { ...policy, startsOn: '2026-06-02' }, 'attention'],
    ['95% of the area insured', { ...policy, insuredAreaHa: 9.5 }, 'insured'],
    ['less than 95% of the area insured', { ...policy, insuredAreaHa: 9.4 }, 'attention'],
  ] as const)('for %s', (_case, given, expected) => {
    expect(coverageStatus(given, 10, today)).toBe(expected);
  });
});

describe('currentCrop', () => {
  const crop = (parcelId: string, seasonYear: number): Crop => ({
    id: `${parcelId}-${String(seasonYear)}`,
    parcelId,
    type: 'wheat',
    seasonYear,
    cultivatedAreaHa: 1,
    notes: '',
  });

  it('returns the latest season of the parcel', () => {
    const crops = [crop('a', 2025), crop('a', 2026), crop('a', 2024), crop('b', 2027)];
    expect(currentCrop(crops, 'a')?.seasonYear).toBe(2026);
  });

  it('returns nothing for a parcel without crops', () => {
    expect(currentCrop([], 'a')).toBeUndefined();
  });
});

describe('effectiveGeometry', () => {
  const square = (size: number): Polygon => ({
    type: 'Polygon',
    coordinates: [
      [
        [0, 0],
        [size, 0],
        [size, size],
        [0, 0],
      ],
    ],
  });
  const parcel: Parcel = {
    id: 'parcel-1',
    number: '1',
    roIdentifierId: 'ro-1',
    importId: 'import-1',
    county: 'Ilfov',
    locality: 'Nuci',
    geometryOriginal: square(1),
    geometryModified: null,
    originalAttributes: {},
  };

  it('is the original boundary until a user edits it', () => {
    expect(effectiveGeometry(parcel)).toBe(parcel.geometryOriginal);
    const geometryModified = square(2);
    expect(effectiveGeometry({ ...parcel, geometryModified })).toBe(geometryModified);
  });
});
