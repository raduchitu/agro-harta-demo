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

  it('has one APIA code per client, and two imports for RO900000001', () => {
    expect(data.roIdentifiers).toHaveLength(7);
    expect(new Set(data.roIdentifiers.map(({ owner }) => owner.id)).size).toBe(7);
    expect(data.imports).toHaveLength(8);
    expect(data.parcels).toHaveLength(40);
    const imports = data.imports.filter(({ roIdentifierId }) => roIdentifierId === 'ro-01');
    expect(imports.map(({ id, fileName }) => [id, fileName])).toEqual([
      ['import-ro-01', 'parcele_RO900000001_demo.zip'],
      ['import-ro-02', 'parcele_RO900000001_2_demo.zip'],
    ]);
  });

  it('gives every parcel the RO identifier of its import', () => {
    for (const { id, importId, roIdentifierId, originalAttributes } of data.parcels) {
      const ofImport = data.imports.find((record) => record.id === importId)?.roIdentifierId;
      expect(roIdentifierId, id).toBe(ofImport);
      const ro = data.roIdentifiers.find((record) => record.id === roIdentifierId);
      expect(originalAttributes['COD_RO'], id).toBe(ro?.code);
    }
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
