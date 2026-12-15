import type { Polygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import { coverageStatus, policyTerm } from '@/domain/coverage';
import { currentCrop, effectiveGeometry, exceedsArea } from '@/domain/parcel';
import {
  CROP_TYPES,
  type Crop,
  type CropKind,
  type InsurancePolicy,
  type Parcel,
} from '@/domain/types';
import locale from '@/lib/locale.ro';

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

describe('policyTerm', () => {
  it.each([
    ['starts tomorrow', { startsOn: '2026-06-02' }, 'notStarted'],
    [
      'starts tomorrow and ends within 30 days',
      { startsOn: '2026-06-02', endsOn: '2026-06-20' },
      'notStarted',
    ],
    ['starts today', { startsOn: today }, 'active'],
    ['ends in 31 days', { endsOn: '2026-07-02' }, 'active'],
    ['ends in 30 days', { endsOn: '2026-07-01' }, 'endsSoon'],
    ['ends today', { endsOn: today }, 'endsSoon'],
    ['ended yesterday', { endsOn: '2026-05-31' }, 'expired'],
  ])('of a policy that %s', (_case, dates, expected) => {
    expect(policyTerm({ ...policy, ...dates }, today)).toBe(expected);
  });
});

describe('exceedsArea', () => {
  // AD-8: both areas are rounded to two decimals, so 19.996 ha counts as 20.00 ha.
  it.each([
    [20, false],
    [20.004, false],
    [20.01, true],
  ])('compares %d ha with a parcel of 19.996 ha', (areaHa, expected) => {
    expect(exceedsArea(areaHa, 19.996)).toBe(expected);
  });
});

describe('crop types', () => {
  it('are the 7 from Phase 0 and the 3 from the APIA-style export', () => {
    expect(CROP_TYPES).toEqual([
      'wheat',
      'corn',
      'sunflower',
      'rapeseed',
      'barley',
      'soybean',
      'alfalfa',
      'twoRowBarley',
      'fodder',
      'uncultivated',
    ]);
  });

  it('have the Romanian names of the architecture document', () => {
    expect(locale.crop).toMatchObject({
      twoRowBarley: 'Orzoaică',
      fodder: 'Plante de nutreț',
      uncultivated: 'Teren necultivat',
    });
    expect(Object.keys(locale.crop).sort()).toEqual([...CROP_TYPES].sort());
  });
});

describe('currentCrop', () => {
  const crop = (parcelId: string, seasonYear: number, kind: CropKind = 'main'): Crop => ({
    id: `${parcelId}-${String(seasonYear)}-${kind}`,
    parcelId,
    type: 'wheat',
    seasonYear,
    kind,
    cultivatedAreaHa: 1,
    notes: '',
  });

  it('returns the latest season of the parcel', () => {
    const crops = [crop('a', 2025), crop('a', 2026), crop('a', 2024), crop('b', 2027)];
    expect(currentCrop(crops, 'a')?.seasonYear).toBe(2026);
  });

  it.each([
    {
      case: 'the second crop of the latest season',
      crops: [crop('a', 2026, 'main'), crop('a', 2026, 'second')],
      expected: 'a-2026-second',
    },
    {
      case: 'the main crop of a season later than a second crop',
      crops: [crop('a', 2026, 'second'), crop('a', 2027, 'main')],
      expected: 'a-2027-main',
    },
    {
      case: 'a second crop without a main crop',
      crops: [crop('a', 2026, 'second')],
      expected: 'a-2026-second',
    },
  ])('returns $case, in any order', ({ crops, expected }) => {
    expect(currentCrop(crops, 'a')?.id).toBe(expected);
    expect(currentCrop(crops.toReversed(), 'a')?.id).toBe(expected);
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
