import type { Polygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import type { InsurancePolicy, Parcel } from '@/domain/types';
import { areaHa } from '@/gis/area';
import { insuredArea, summarizeParcel } from '@/store/parcelSummary';

const TODAY = '2026-06-01';
const data = generateSeed({ referenceDate: TODAY });

function parcel(id: string): Parcel {
  const found = data.parcels.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`No parcel ${id}`);
  return found;
}

describe('parcel summary', () => {
  it('gives the values of a parcel of a farmer', () => {
    const summary = summarizeParcel(parcel('parcel-001'), data, TODAY);
    const { areaHa: area, insuredAreaHa, ...rest } = summary;
    expect(rest).toEqual({
      id: 'parcel-001',
      number: '001',
      owner: 'Maria Ionescu (demo)',
      roCode: 'RO900000007',
      county: 'Ilfov',
      locality: 'Moara Vlăsiei',
      crop: 'corn',
      status: 'insured',
      provider: 'Asigurări Câmpia (demo)',
    });
    expect(area).toBeCloseTo(30.9, 2);
    expect(insuredAreaHa).toBeCloseTo(30.9, 2);
  });

  it('gives the company that owns a parcel', () => {
    expect(summarizeParcel(parcel('parcel-016'), data, TODAY).owner).toBe('Agro Farm SRL (demo)');
  });

  it('measures the edited boundary, also for the coverage status', () => {
    const original = parcel('parcel-001');
    // A square of about 80 ha: the policy covers less than half of it.
    const geometryModified: Polygon = {
      type: 'Polygon',
      coordinates: [
        [
          [26.29, 44.61],
          [26.301, 44.61],
          [26.301, 44.618],
          [26.29, 44.618],
          [26.29, 44.61],
        ],
      ],
    };
    const summary = summarizeParcel({ ...original, geometryModified }, data, TODAY);
    expect(summary.areaHa).toBe(areaHa(geometryModified));
    expect(summary.status).toBe('attention');
    expect(summary.insuredAreaHa).toBe(30.9);
  });

  it('has no crop when the parcel has no crop record', () => {
    expect(summarizeParcel(parcel('parcel-001'), { ...data, crops: [] }, TODAY).crop).toBeNull();
  });
});

describe('insured area of a 10 ha parcel', () => {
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

  it.each([
    ['no policy', undefined, 0],
    ['a policy for the whole area', policy, 10],
    ['a policy for 6 ha', { ...policy, insuredAreaHa: 6 }, 6],
    ['a policy for 12 ha', { ...policy, insuredAreaHa: 12 }, 10],
    ['a policy that starts today', { ...policy, startsOn: TODAY }, 10],
    ['a policy that starts tomorrow', { ...policy, startsOn: '2026-06-02' }, 0],
    ['a policy that ends today', { ...policy, endsOn: TODAY }, 10],
    ['a policy that ended yesterday', { ...policy, endsOn: '2026-05-31' }, 0],
    ['a policy that ends in 14 days', { ...policy, endsOn: '2026-06-15' }, 10],
  ] as const)('with %s', (_case, given, expected) => {
    expect(insuredArea(given, 10, TODAY)).toBe(expected);
  });
});
