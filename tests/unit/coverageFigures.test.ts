import type { Polygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import type { DemoData, InsurancePolicy } from '@/domain/types';
import { coverageFigures } from '@/features/dashboard/coverageFigures';
import { areaHa } from '@/gis/area';
import type { ParcelSummary } from '@/store';
import { summarizeParcel } from '@/store/parcelSummary';

const TODAY = '2026-06-01';
const data = generateSeed({ referenceDate: TODAY });

const summaries = (given: DemoData): ParcelSummary[] =>
  given.parcels.map((parcel) => summarizeParcel(parcel, given, TODAY));

/** Only parcel 001, which has 30,90 ha and a policy for all of it. */
const PARCEL_ID = 'parcel-001';
const single: DemoData = { ...data, parcels: data.parcels.filter(({ id }) => id === PARCEL_ID) };

describe('coverage figures', () => {
  it('add up to the total area of all parcels', () => {
    const all = summaries(data);
    const { insuredHa, uninsuredHa } = coverageFigures(all);
    const totalHa = all.reduce((sum, parcel) => sum + parcel.areaHa, 0);
    expect(all).toHaveLength(40);
    expect(insuredHa).toBeCloseTo(809.34, 2);
    expect(uninsuredHa).toBeCloseTo(485.37, 2);
    expect(totalHa).toBeCloseTo(1294.71, 2);
    expect(insuredHa + uninsuredHa).toBeCloseTo(totalHa, 9);
  });

  it('are zero without parcels', () => {
    expect(coverageFigures([])).toEqual({ insuredHa: 0, uninsuredHa: 0 });
  });

  it('split a partially insured parcel', () => {
    const [parcel] = summaries(single);
    if (!parcel) throw new Error('No parcel');
    expect(coverageFigures([{ ...parcel, areaHa: 10, insuredAreaHa: 6 }])).toEqual({
      insuredHa: 6,
      uninsuredHa: 4,
    });
  });

  it.each([
    ['larger', 0.011, 30.9],
    ['smaller', 0.002, null],
  ])('use the edited boundary when it is %s', (_case, width, insuredHa) => {
    const geometryModified: Polygon = {
      type: 'Polygon',
      coordinates: [
        [
          [26.29, 44.61],
          [26.29 + width, 44.61],
          [26.29 + width, 44.618],
          [26.29, 44.618],
          [26.29, 44.61],
        ],
      ],
    };
    const edited = {
      ...single,
      parcels: single.parcels.map((parcel) => ({ ...parcel, geometryModified })),
    };
    const area = areaHa(geometryModified);
    // The policy cannot insure more than the smaller boundary.
    const expectedInsured = insuredHa ?? area;
    expect(coverageFigures(summaries(edited))).toEqual({
      insuredHa: expectedInsured,
      uninsuredHa: area - expectedInsured,
    });
  });

  it('follow a policy that is replaced, removed and added', () => {
    const policy = data.policies.find(({ parcelId }) => parcelId === PARCEL_ID);
    if (!policy) throw new Error('No policy');
    const [parcel] = summaries(single);
    if (!parcel) throw new Error('No parcel');
    const expectFigures = (policies: InsurancePolicy[], insuredHa: number) => {
      const figures = coverageFigures(summaries({ ...single, policies }));
      expect(figures.insuredHa).toBeCloseTo(insuredHa, 2);
      expect(figures.uninsuredHa).toBeCloseTo(parcel.areaHa - insuredHa, 2);
    };

    expectFigures([policy], 30.9);
    expectFigures([{ ...policy, insuredAreaHa: 12 }], 12);
    expectFigures([], 0);
    expectFigures([{ ...policy, id: 'policy-new', insuredAreaHa: 20 }], 20);
  });
});
