/**
 * Writes sample shapefiles in Stereo 70 for the import demo: `npm run data:shp`.
 * Parcels lie in physical blocks that the seeded data leaves empty, except those in Brăila: they
 * lie outside every block, so only their attributes tell the location.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  buildBlocks,
  quadToPolygon,
  splitBlock,
  type BlockShape,
  type Quad,
} from '../src/data/blocks';
import { DEFAULT_SEED } from '../src/data/generateSeed';
import { createRandom } from '../src/data/random';
import { areaHa } from '../src/gis/area';
import { buildShapefileZip, type ShapefileOptions, type ShapefileRow } from './shapefile';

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

/** In metres. Invented, on farmland near the town. */
const BRAILA_FIELD: BlockShape = {
  id: 'BR-FIELD',
  locality: 'Însurăței',
  county: 'Brăila',
  quad: [
    [708600, 384150],
    [710020, 384090],
    [710070, 385000],
    [708630, 385040],
  ],
};

/** National crop codes: wheat, two-row barley, corn, fodder and uncultivated land (AD-13). */
const BRAILA_PARCELS = [
  { parcel_nr: 101, crop_code: 101, sown_on: { date: '2025-10-12' } },
  { parcel_nr: 102, crop_code: 106, sown_on: { date: '2025-10-05' } },
  { parcel_nr: 103, crop_code: 108, sown_on: { date: '2026-04-18' } },
  { parcel_nr: 104, crop_code: 451, sown_on: { date: '2026-03-15' } },
  // Nothing is sown on uncultivated land, so this date is blank.
  { parcel_nr: 105, crop_code: 970, sown_on: { date: '' } },
];

/** Shapefile outer rings run clockwise. */
function outerRing([sw, se, ne, nw]: Quad): [number, number][] {
  return [sw, nw, ne, se, sw].map(([x = 0, y = 0]): [number, number] => [x, y]);
}

function writeSample(name: string, rows: ShapefileRow[], options: ShapefileOptions): void {
  const file = path.join(OUTPUT_DIR, `${name}.zip`);
  writeFileSync(file, buildShapefileZip(name, rows, options));
  console.log(`${file}: ${String(rows.length)} parcels`);
}

const blocks = buildBlocks(createRandom(DEFAULT_SEED));
mkdirSync(OUTPUT_DIR, { recursive: true });

for (const { name, blockId, strips, withPrj } of SAMPLES) {
  const block = blocks.find(({ id }) => id === blockId);
  if (!block) throw new Error(`Unknown block ${blockId}`);
  const rows = splitBlock(block, strips).map((quad, index): ShapefileRow => ({
    ring: outerRing(quad),
    attributes: {
      NR_PARC: `D${String(index + 1)}`,
      BLOC_FIZ: block.id,
      JUDET: block.county,
      LOCALIT: block.locality,
      SUPRAF_HA: areaHa(quadToPolygon(quad)),
      OBS: 'DATE DEMONSTRATIVE',
    },
  }));
  writeSample(name, rows, { prj: withPrj ? STEREO_70_PRJ : undefined });
}

// The columns of AD-13, and two more: `sown_on` and `obs`. Like a real export, without a `.cpg`.
const brailaRows = splitBlock(BRAILA_FIELD, BRAILA_PARCELS.length).map((quad, index) => ({
  ring: outerRing(quad),
  attributes: {
    farm_id: 'RO900000005',
    year: 2026,
    judet: 'BR',
    siruta: 900001, // Invented, like the block number.
    commune: BRAILA_FIELD.locality,
    bloc_nr: 9001,
    area_dec: areaHa(quadToPolygon(quad)),
    obs: 'DATE DEMONSTRATIVE',
    ...BRAILA_PARCELS[index],
  },
}));
writeSample('demo-braila-apia', brailaRows, { prj: STEREO_70_PRJ, withCpg: false });
