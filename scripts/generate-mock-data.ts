/**
 * Writes the seeded data to demo-data/ for inspection, for example in QGIS: `npm run data:dump`.
 * The application does not read these files; it calls generateSeed itself (AD-9).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { FeatureCollection } from 'geojson';
import { generateSeed } from '../src/data/generateSeed';
import { today } from '../src/lib/dates';

const OUTPUT_DIR = path.resolve(import.meta.dirname, '../demo-data');

const data = generateSeed({ referenceDate: today() });

const parcels: FeatureCollection = {
  type: 'FeatureCollection',
  features: data.parcels.map(({ id, geometryOriginal, originalAttributes }) => ({
    type: 'Feature',
    id,
    geometry: geometryOriginal,
    properties: originalAttributes,
  })),
};
const blocks: FeatureCollection = {
  type: 'FeatureCollection',
  features: data.physicalBlocks.map(({ id, locality, county, geometry }) => ({
    type: 'Feature',
    id,
    geometry,
    properties: { id, locality, county },
  })),
};

mkdirSync(OUTPUT_DIR, { recursive: true });
const files = { 'seed.json': data, 'parcels.geojson': parcels, 'physical-blocks.geojson': blocks };
for (const [name, content] of Object.entries(files)) {
  writeFileSync(path.join(OUTPUT_DIR, name), JSON.stringify(content, null, 2));
}
console.log(`Wrote ${Object.keys(files).join(', ')} to ${OUTPUT_DIR}`);
