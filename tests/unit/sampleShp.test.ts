import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { bbox } from '@turf/bbox';
import { booleanWithin } from '@turf/boolean-within';
import { unzipSync } from 'fflate';
import type { Polygon, Position } from 'geojson';
import { parseDbf, parseShp } from 'shpjs';
import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import { areaHa } from '@/gis/area';
import { stereo70ToWgs84 } from '@/gis/projection';

const SAMPLES_DIR = path.resolve(import.meta.dirname, '../../public/samples');
/** It has the columns of AD-13, and two more: `sown_on` and `obs`. */
const OFFICIAL_FILE = 'demo-braila-apia.zip';
const { parcels, physicalBlocks } = generateSeed({ referenceDate: '2026-06-01' });

function readSample(fileName: string) {
  const files = unzipSync(new Uint8Array(readFileSync(path.join(SAMPLES_DIR, fileName))));
  const entry = (extension: string): ArrayBuffer | undefined => {
    const name = Object.keys(files).find((key) => key.endsWith(extension));
    return name ? files[name]?.slice().buffer : undefined;
  };
  return { shp: entry('.shp'), dbf: entry('.dbf'), cpg: entry('.cpg'), prj: entry('.prj') };
}

const toWgs84 = (polygon: Polygon): Polygon => ({
  type: 'Polygon',
  coordinates: polygon.coordinates.map((ring: Position[]) => ring.map(stereo70ToWgs84)),
});

function boxesOverlap(a: Polygon, b: Polygon): boolean {
  const [westA, southA, eastA, northA] = bbox(a);
  const [westB, southB, eastB, northB] = bbox(b);
  return westA <= eastB && westB <= eastA && southA <= northB && southB <= northA;
}

describe('sample SHP files', () => {
  const fileNames = readdirSync(SAMPLES_DIR);
  const blockFiles = fileNames.filter((name) => name !== OFFICIAL_FILE);

  it('include one file without a .prj', () => {
    expect(fileNames).toHaveLength(4);
    expect(fileNames.filter((name) => !readSample(name).prj)).toEqual([
      'demo-teleorman-fara-prj.zip',
    ]);
  });

  it('include one file with the official columns, outside every block and without a .cpg', () => {
    const { shp, dbf, cpg, prj } = readSample(OFFICIAL_FILE);
    if (!shp || !dbf) throw new Error('Incomplete sample');
    expect(cpg).toBeUndefined();
    expect(prj).toBeDefined();
    const geometries = (parseShp(shp) as Polygon[]).map(toWgs84);
    const rows = parseDbf(dbf, new TextEncoder().encode('utf-8'));
    expect(rows).toHaveLength(geometries.length);

    geometries.forEach((geometry, index) => {
      expect(rows[index]).toMatchObject({
        farm_id: 'RO900000005',
        judet: 'BR',
        commune: 'Însurăței',
        year: 2026,
        area_dec: expect.closeTo(areaHa(geometry), 2),
      });
      for (const block of physicalBlocks) {
        expect(boxesOverlap(geometry, block.geometry), block.id).toBe(false);
      }
    });
    const cropCodes = rows.map((row) => row?.['crop_code'] as number);
    expect(cropCodes).toEqual(expect.arrayContaining([106, 451, 970]));
    const dates = rows.map((row) => row?.['sown_on'] as Date);
    expect(dates.filter((date) => Number.isNaN(date.getTime()))).toHaveLength(1);
  });

  it.each(blockFiles)('%s holds parcels inside an empty physical block', (fileName) => {
    const { shp, dbf, cpg } = readSample(fileName);
    if (!shp || !dbf || !cpg) throw new Error('Incomplete sample');
    const geometries = parseShp(shp) as Polygon[];
    const rows = parseDbf(dbf, cpg);
    expect(geometries.length).toBeGreaterThan(0);
    expect(rows).toHaveLength(geometries.length);

    geometries.forEach((geometry, index) => {
      const block = physicalBlocks.find(({ id }) => id === rows[index]?.['BLOC_FIZ']);
      if (!block) throw new Error('Unknown block');
      expect(rows[index]).toMatchObject({ JUDET: block.county, LOCALIT: block.locality });
      expect(booleanWithin(toWgs84(geometry), block.geometry)).toBe(true);
      expect(
        parcels.some(({ originalAttributes }) => originalAttributes['BLOC_FIZ'] === block.id),
      ).toBe(false);
    });
  });
});
