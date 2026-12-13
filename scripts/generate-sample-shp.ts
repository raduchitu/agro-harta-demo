/**
 * Writes sample shapefiles in Stereo 70 for the import demo: `npm run data:shp`.
 * Parcels lie in physical blocks that the seeded data leaves empty.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { buildBlocks, quadToPolygon, splitBlock } from '../src/data/blocks';
import { DEFAULT_SEED } from '../src/data/generateSeed';
import { createRandom } from '../src/data/random';
import { areaHa } from '../src/gis/area';
import { buildShapefileZip, type ShapefileRow } from './shapefile';

const OUTPUT_DIR = path.resolve(import.meta.dirname, '../public/samples');

/** What ESRI and QGIS write for EPSG:3844. It has no datum shift, like real files. */
const STEREO_70_PRJ =
  'PROJCS["Pulkovo_1942_Adj_58_Stereo_70",GEOGCS["GCS_Pulkovo_1942_Adj_1958",' +
  'DATUM["D_Pulkovo_1942_Adj_1958",SPHEROID["Krasovsky_1940",6378245.0,298.3]],' +
  'PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]],' +
  'PROJECTION["Double_Stereographic"],PARAMETER["False_Easting",500000.0],' +
  'PARAMETER["False_Northing",500000.0],PARAMETER["Central_Meridian",25.0],' +
  'PARAMETER["Scale_Factor",0.99975],PARAMETER["Latitude_Of_Origin",46.0],UNIT["Meter",1.0]]';

const SAMPLES = [
  { name: 'demo-ialomita-stereo70', blockId: 'IL-0004', strips: 4, withPrj: true },
  { name: 'demo-constanta-stereo70', blockId: 'CT-0003', strips: 5, withPrj: true },
  { name: 'demo-teleorman-fara-prj', blockId: 'TR-0004', strips: 3, withPrj: false },
];

const blocks = buildBlocks(createRandom(DEFAULT_SEED));
mkdirSync(OUTPUT_DIR, { recursive: true });

for (const { name, blockId, strips, withPrj } of SAMPLES) {
  const block = blocks.find(({ id }) => id === blockId);
  if (!block) throw new Error(`Unknown block ${blockId}`);
  const rows = splitBlock(block, strips).map((quad, index): ShapefileRow => {
    const [sw, se, ne, nw] = quad;
    return {
      // Shapefile outer rings run clockwise.
      ring: [sw, nw, ne, se, sw].map(([x = 0, y = 0]): [number, number] => [x, y]),
      attributes: {
        NR_PARC: `D${String(index + 1)}`,
        BLOC_FIZ: block.id,
        JUDET: block.county,
        LOCALIT: block.locality,
        SUPRAF_HA: areaHa(quadToPolygon(quad)),
        OBS: 'DATE DEMONSTRATIVE',
      },
    };
  });
  const file = path.join(OUTPUT_DIR, `${name}.zip`);
  writeFileSync(file, buildShapefileZip(name, rows, withPrj ? STEREO_70_PRJ : undefined));
  console.log(`${file}: ${String(rows.length)} parcels`);
}
