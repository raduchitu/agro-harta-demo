import type { Polygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import type { Parcel } from '@/domain/types';
import { areaHa } from '@/gis/area';
import { summarizeParcel } from '@/store/parcelSummary';

const TODAY = '2026-06-01';
const data = generateSeed({ referenceDate: TODAY });

function parcel(id: string): Parcel {
  const found = data.parcels.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`No parcel ${id}`);
  return found;
}

describe('parcel summary', () => {
  it('gives the values of a parcel of a farmer', () => {
    const { areaHa: area, ...rest } = summarizeParcel(parcel('parcel-001'), data, TODAY);
    expect(rest).toEqual({
      id: 'parcel-001',
      number: '001',
      owner: 'Maria Ionescu (demo)',
      roCode: 'RO900000007',
      county: 'Ilfov',
      locality: 'Moara Vlăsiei',
      crop: 'corn',
      status: 'insured',
    });
    expect(area).toBeCloseTo(30.9, 2);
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
  });

  it('has no crop when the parcel has no crop record', () => {
    expect(summarizeParcel(parcel('parcel-001'), { ...data, crops: [] }, TODAY).crop).toBeNull();
  });
});
