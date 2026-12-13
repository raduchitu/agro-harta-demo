import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { booleanWithin } from '@turf/boolean-within';
import { unzipSync } from 'fflate';
import type { Polygon, Position } from 'geojson';
import { parseDbf, parseShp } from 'shpjs';
import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import { stereo70ToWgs84 } from '@/gis/projection';

const SAMPLES_DIR = path.resolve(import.meta.dirname, '../../public/samples');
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

describe('sample SHP files', () => {
  const fileNames = readdirSync(SAMPLES_DIR);

  it('include one file without a .prj', () => {
    expect(fileNames).toHaveLength(3);
    expect(fileNames.filter((name) => !readSample(name).prj)).toEqual([
      'demo-teleorman-fara-prj.zip',
    ]);
  });

  it.each(fileNames)('%s holds parcels inside an empty physical block', (fileName) => {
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
