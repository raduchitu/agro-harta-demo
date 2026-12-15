import { booleanWithin } from '@turf/boolean-within';
import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import { coverageStatus } from '@/domain/coverage';
import { areaHa } from '@/gis/area';

const referenceDate = '2026-06-01';
const data = generateSeed({ referenceDate });

describe('generateSeed', () => {
  it('returns the same data for the same seed and date', () => {
    expect(generateSeed({ referenceDate })).toEqual(data);
  });

  it('returns different shapes for another seed', () => {
    expect(generateSeed({ seed: 7, referenceDate }).parcels).not.toEqual(data.parcels);
  });

  it('meets the minimum counts of spec section 8', () => {
    expect(data.holdings.length).toBeGreaterThanOrEqual(2);
    expect(data.companies.length).toBeGreaterThanOrEqual(4);
    expect(data.farmers.length).toBeGreaterThanOrEqual(3);
    expect(data.roIdentifiers.length).toBeGreaterThanOrEqual(6);
    expect(data.parcels.length).toBeGreaterThanOrEqual(30);
    expect(data.parcels.length).toBeLessThanOrEqual(50);
    expect(data.physicalBlocks.length).toBeGreaterThanOrEqual(15);
    expect(data.physicalBlocks.length).toBeLessThanOrEqual(20);
    expect(new Set(data.physicalBlocks.map(({ county }) => county))).toEqual(
      new Set(['Ilfov', 'Călărași', 'Ialomița', 'Teleorman', 'Constanța']),
    );
  });

  it('places every parcel inside the physical block named in its attributes', () => {
    for (const parcel of data.parcels) {
      const block = data.physicalBlocks.find(
        ({ id }) => id === parcel.originalAttributes['BLOC_FIZ'],
      );
      expect(block, parcel.id).toBeDefined();
      if (block) expect(booleanWithin(parcel.geometryOriginal, block.geometry)).toBe(true);
    }
  });

  it('grows only the 7 demo crops', () => {
    const demoCrops = ['wheat', 'corn', 'sunflower', 'rapeseed', 'barley', 'soybean', 'alfalfa'];
    expect(new Set(data.crops.map(({ type }) => type))).toEqual(new Set(demoCrops));
  });

  it('marks every crop as a main crop', () => {
    expect(new Set(data.crops.map(({ kind }) => kind))).toEqual(new Set(['main']));
  });

  it('uses every id once', () => {
    for (const table of Object.values(data)) {
      const ids = table.map((row: { id: string }) => row.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('marks invented names as demo data', () => {
    const names = [...data.holdings, ...data.companies, ...data.farmers, ...data.users];
    expect(names.every(({ name }) => name.endsWith('(demo)'))).toBe(true);
  });

  it('contains parcels with every coverage status', () => {
    const statuses = data.parcels.map((parcel) =>
      coverageStatus(
        data.policies.find(({ parcelId }) => parcelId === parcel.id),
        areaHa(parcel.geometryOriginal),
        referenceDate,
      ),
    );
    expect(new Set(statuses)).toEqual(new Set(['insured', 'uninsured', 'attention']));
  });
});
