import { describe, expect, it } from 'vitest';
import type { Crop, InsurancePolicy } from '@/domain/types';
import { largerRecords } from '@/features/boundary-editing/largerRecords';

const TODAY = '2026-06-01';
const PARCEL_ID = 'parcel-001';
const PARCEL_HA = 30;

const crop = (values: Partial<Crop> = {}): Crop => ({
  id: 'crop-1',
  parcelId: PARCEL_ID,
  type: 'wheat',
  seasonYear: 2026,
  kind: 'main',
  cultivatedAreaHa: 30.9,
  notes: '',
  ...values,
});

const policy = (values: Partial<InsurancePolicy> = {}): InsurancePolicy => ({
  id: 'policy-1',
  parcelId: PARCEL_ID,
  policyNumber: 'TEST-1',
  provider: 'Asigurător test',
  product: 'Produs test',
  insuredAreaHa: 30.9,
  insuredCrop: 'wheat',
  insuredAmountRon: 150000,
  startsOn: '2026-01-01',
  endsOn: '2026-12-31',
  ...values,
});

const find = (crops: Crop[], policies: InsurancePolicy[], parcelAreaHa = PARCEL_HA) =>
  largerRecords({ id: PARCEL_ID, areaHa: parcelAreaHa }, { crops, policies }, TODAY);

const NONE = { crop: null, policy: null };

describe('the records larger than the parcel', () => {
  it('are the current crop and the policy', () => {
    expect(find([crop()], [policy()])).toEqual({ crop: crop(), policy: policy() });
  });

  it('are only the crop for a parcel without a policy', () => {
    expect(find([crop()], [])).toEqual({ crop: crop(), policy: null });
  });

  it('are only the policy when the crop fits', () => {
    const fitting = crop({ cultivatedAreaHa: 12 });
    expect(find([fitting], [policy()])).toEqual({ crop: null, policy: policy() });
  });

  it('do not exist for a parcel without records', () => {
    expect(find([], [])).toEqual(NONE);
  });

  it('do not include an area equal at two decimals', () => {
    const records = [[crop()], [policy()]] as const;
    expect(find([...records[0]], [...records[1]], 30.8951)).toEqual(NONE);
    expect(find([...records[0]], [...records[1]], 30.8949)).not.toEqual(NONE);
  });

  it('do not include an expired policy, but one that ends today or has not started', () => {
    const ending = (endsOn: string) => [policy({ endsOn })];
    expect(find([], ending('2026-05-31'))).toEqual(NONE);
    expect(find([], ending(TODAY)).policy).not.toBeNull();
    expect(find([], [policy({ startsOn: '2026-07-01' })]).policy).not.toBeNull();
  });

  it('do not include a crop of an earlier season', () => {
    const earlier = crop({ id: 'crop-0', seasonYear: 2025 });
    expect(find([earlier, crop({ cultivatedAreaHa: 12 })], [])).toEqual(NONE);
  });

  it('do not include the records of another parcel', () => {
    const parcelId = 'parcel-002';
    expect(find([crop({ parcelId })], [policy({ parcelId })])).toEqual(NONE);
  });
});
