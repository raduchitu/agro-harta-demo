import { readFileSync } from 'node:fs';
import path from 'node:path';
import { booleanWithin } from '@turf/boolean-within';
import { strToU8, unzipSync, zipSync } from 'fflate';
import type { Position } from 'geojson';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import type { AreaGeometry } from '@/domain/types';
import { areaHa } from '@/gis/area';
import { stereo70ToWgs84 } from '@/gis/projection';
import { parseShpZip, ShpImportError, type ShpImportReason } from '@/gis/shpImport';
import {
  buildShapefileZip,
  type ShapefileOptions,
  type ShapefileRow,
} from '../../scripts/shapefile';

const SAMPLES_DIR = path.resolve(import.meta.dirname, '../../public/samples');
const METRES_PER_DEGREE = 111_320;

type Files = Record<string, Uint8Array>;
type Attributes = ShapefileRow['attributes'];

const sampleFile = (name: string) => new File([readFileSync(path.join(SAMPLES_DIR, name))], name);
const zipFile = (files: Files) => new File([zipSync(files).slice()], 'test.zip');
const parse = (files: Files) => parseShpZip(zipFile(files));

/** A clockwise square. */
function square([x = 0, y = 0]: Position, size: number): [number, number][] {
  return [
    [x, y],
    [x, y + size],
    [x + size, y + size],
    [x + size, y],
    [x, y],
  ];
}

const IN_STEREO_70: Position = [600_000, 340_000];
const IN_DEGREES: Position = [27, 44.6];

/** The files of a layer named `strat`, with one square parcel of 1 ha per row of attributes. */
function layerFiles(attributes: Attributes[], options?: ShapefileOptions): Files {
  const [x = 0, y = 0] = IN_STEREO_70;
  const rows = attributes.map((row, index) => ({
    ring: square([x + index * 200, y], 100),
    attributes: row,
  }));
  return unzipSync(buildShapefileZip('strat', rows, options));
}

/** One parcel at this place, in a file with this `.prj`. */
function placedFiles(corner: Position, size: number, prj?: string): Files {
  const rows = [{ ring: square(corner, size), attributes: { nume: 'A' } }];
  return unzipSync(buildShapefileZip('strat', rows, { prj }));
}

function fileOf(files: Files, name: string): Uint8Array {
  const bytes = files[name];
  if (!bytes) throw new Error(`No file ${name}`);
  return bytes;
}

const viewOf = (bytes: Uint8Array) =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/** Overwrites the start of one cell in the `.dbf`, to write what the writer cannot. */
function setCell(files: Files, row: number, column: number, value: Uint8Array): void {
  const dbf = fileOf(files, 'strat.dbf');
  const view = viewOf(dbf);
  let at = view.getUint16(8, true) + row * view.getUint16(10, true) + 1;
  for (let index = 0; index < column; index += 1) at += view.getUint8(32 + index * 32 + 16);
  dbf.set(value, at);
}

function setColumnType(files: Files, column: number, type: string): void {
  fileOf(files, 'strat.dbf')[32 + column * 32 + 11] = type.charCodeAt(0);
}

/** Every record of the writer has one ring of five points. */
const RECORD_BYTES = 8 + 48 + 5 * 16;

function removeBoundary({ 'strat.shp': shp }: Files, row: number): void {
  if (!shp) throw new Error('No .shp');
  viewOf(shp).setInt32(100 + row * RECORD_BYTES + 8, 0, true);
}

function setShapeType({ 'strat.shp': shp }: Files, type: number): void {
  if (!shp) throw new Error('No .shp');
  viewOf(shp).setInt32(32, type, true);
}

/** A file with one record: one part per ring. PolygonZ (15) and PolygonM (25) add a value per point. */
function buildShp(rings: Position[][], type: 5 | 15 | 25 = 5): Uint8Array {
  const hasValues = type !== 5;
  const points = rings.flat();
  const pointsAt = 44 + 4 * rings.length;
  const contentBytes = pointsAt + points.length * 16 + (hasValues ? 16 + points.length * 8 : 0);
  const shp = new Uint8Array(108 + contentBytes);
  const view = viewOf(shp);
  view.setInt32(0, 9994);
  view.setInt32(24, shp.length / 2);
  view.setInt32(28, 1000, true);
  view.setInt32(32, type, true);
  view.setInt32(100, 1);
  view.setInt32(104, contentBytes / 2);
  view.setInt32(108, type, true);
  view.setInt32(108 + 36, rings.length, true);
  view.setInt32(108 + 40, points.length, true);
  let firstPoint = 0;
  rings.forEach((ring, index) => {
    view.setInt32(108 + 44 + index * 4, firstPoint, true);
    firstPoint += ring.length;
  });
  points.forEach(([x = 0, y = 0], index) => {
    view.setFloat64(108 + pointsAt + index * 16, x, true);
    view.setFloat64(108 + pointsAt + index * 16 + 8, y, true);
    if (hasValues) {
      view.setFloat64(108 + pointsAt + points.length * 16 + 16 + index * 8, 85.5, true);
    }
  });
  return shp;
}

const pointsOf = (geometry: AreaGeometry | undefined): Position[] =>
  geometry?.type === 'Polygon'
    ? geometry.coordinates.flat()
    : (geometry?.coordinates.flat(2) ?? []);

/** How far the first point of the first parcel is from this position. */
async function distanceM(files: Promise<{ parcels: { geometry: AreaGeometry }[] }>, to: Position) {
  const [lon = NaN, lat = NaN] = pointsOf((await files).parcels[0]?.geometry)[0] ?? [];
  const [refLon = NaN, refLat = NaN] = to;
  const east = (lon - refLon) * METRES_PER_DEGREE * Math.cos((refLat * Math.PI) / 180);
  return Math.hypot(east, (lat - refLat) * METRES_PER_DEGREE);
}

async function expectReason(result: Promise<unknown>, reason: ShpImportReason) {
  const error: unknown = await result.then(
    () => null,
    (thrown: unknown) => thrown,
  );
  expect(error).toBeInstanceOf(ShpImportError);
  expect(error).toMatchObject({ reason });
}

// --- Projections ---------------------------------------------------------------

const DEGREE_UNIT = 'PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]';
const WGS84_ESRI = `GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],${DEGREE_UNIT}`;
const WGS84_OGC =
  'GEOGCS["WGS 84",DATUM["WGS_1984",SPHEROID["WGS 84",6378137,298.257223563,' +
  'AUTHORITY["EPSG","7030"]],AUTHORITY["EPSG","6326"]],PRIMEM["Greenwich",0],' +
  'UNIT["degree",0.0174532925199433],AXIS["Latitude",NORTH],AXIS["Longitude",EAST],' +
  'AUTHORITY["EPSG","4326"]]';
const ETRS89 = `GEOGCS["GCS_ETRS_1989",DATUM["D_ETRS_1989",SPHEROID["GRS_1980",6378137.0,298.257222101]],${DEGREE_UNIT}`;
const PULKOVO = `GEOGCS["GCS_Pulkovo_1942_Adj_1958",DATUM["D_Pulkovo_1942_Adj_1958",SPHEROID["Krasovsky_1940",6378245.0,298.3]],${DEGREE_UNIT}`;
const UTM_35N =
  `PROJCS["WGS_1984_UTM_Zone_35N",${WGS84_ESRI},PROJECTION["Transverse_Mercator"],` +
  'PARAMETER["False_Easting",500000.0],PARAMETER["False_Northing",0.0],' +
  'PARAMETER["Central_Meridian",27.0],PARAMETER["Scale_Factor",0.9996],' +
  'PARAMETER["Latitude_Of_Origin",0.0],UNIT["Meter",1.0]]';

const stereo70Esri = (datum: string) =>
  `PROJCS["Stereo_70",GEOGCS["GCS",DATUM["${datum}",SPHEROID["Krasovsky_1940",6378245.0,298.3]],` +
  `${DEGREE_UNIT},PROJECTION["Double_Stereographic"],PARAMETER["False_Easting",500000.0],` +
  'PARAMETER["False_Northing",500000.0],PARAMETER["Central_Meridian",25.0],' +
  'PARAMETER["Scale_Factor",0.99975],PARAMETER["Latitude_Of_Origin",46.0],UNIT["Meter",1.0]]';
const stereo70Ogc = (datum: string, shift = '') =>
  `PROJCS["${datum} / Stereo70",GEOGCS["${datum}",DATUM["${datum}",` +
  `SPHEROID["Krassowsky 1940",6378245,298.3,AUTHORITY["EPSG","7024"]]${shift}],` +
  'PRIMEM["Greenwich",0],UNIT["degree",0.0174532925199433]],PROJECTION["Oblique_Stereographic"],' +
  'PARAMETER["latitude_of_origin",46],PARAMETER["central_meridian",25],' +
  'PARAMETER["scale_factor",0.99975],PARAMETER["false_easting",500000],' +
  'PARAMETER["false_northing",500000],UNIT["metre",1],AXIS["Northing",NORTH],AXIS["Easting",EAST]]';

const STEREO_70_TEXTS = {
  'ESRI, Pulkovo': stereo70Esri('D_Pulkovo_1942_Adj_1958'),
  'ESRI, Dealul Piscului': stereo70Esri('D_Dealul_Piscului_1970'),
  'OGC, Pulkovo': stereo70Ogc('Pulkovo_1942_58'),
  'OGC, Pulkovo, with TOWGS84': stereo70Ogc(
    'Pulkovo_1942_58',
    ',TOWGS84[2.329,-147.042,-92.08,0.309,-0.325,-0.497,5.69]',
  ),
  'OGC, Dealul Piscului': stereo70Ogc('Dealul_Piscului_1970'),
  'OGC, Dealul Piscului, with TOWGS84': stereo70Ogc(
    'Dealul_Piscului_1970',
    ',TOWGS84[28,-121,-77,0,0,0,0]',
  ),
};

/**
 * The first corner of each file, from PROJ 9.5.1 (pyproj 3.7.2, EPSG v11.022), EPSG:3844 to
 * EPSG:4326. It is the south-west corner of the first parcel.
 */
const SAMPLES = [
  { name: 'demo-ialomita-stereo70.zip', parcels: 4, corner: [27.02349314, 44.64659285] },
  { name: 'demo-constanta-stereo70.zip', parcels: 5, corner: [28.49269428, 44.0169523] },
  { name: 'demo-teleorman-fara-prj.zip', parcels: 3, corner: [25.62245715, 44.07713676] },
  { name: 'demo-braila-apia.zip', parcels: 5, corner: [27.64159529, 44.9264351] },
];

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('the sample files', () => {
  it.each(SAMPLES)(
    '$name lies within 1 m of the PROJ result',
    async ({ name, parcels, corner }) => {
      const shp = parseShpZip(sampleFile(name));
      expect(await distanceM(shp, corner)).toBeLessThan(1);
      expect(await shp).toMatchObject({
        fileName: name,
        crsSource: name.includes('fara-prj') ? 'assumed-stereo70' : 'prj',
        skippedRows: 0,
      });
      expect((await shp).parcels).toHaveLength(parcels);
    },
  );

  it('gives the parcels with every column of the file', async () => {
    const { parcels } = await parseShpZip(sampleFile('demo-ialomita-stereo70.zip'));
    const block = generateSeed({ referenceDate: '2026-06-01' }).physicalBlocks.find(
      ({ id }) => id === 'IL-0004',
    );
    if (!block) throw new Error('No block');
    expect(parcels.map(({ number }) => number)).toEqual(['1', '2', '3', '4']);
    for (const { geometry, attributes } of parcels) {
      expect(booleanWithin(geometry as typeof block.geometry, block.geometry)).toBe(true);
      expect(attributes).toEqual({
        NR_PARC: expect.stringMatching(/^D[1-4]$/),
        BLOC_FIZ: 'IL-0004',
        JUDET: 'Ialomița',
        LOCALIT: 'Căzănești',
        SUPRAF_HA: expect.closeTo(areaHa(geometry), 1),
        OBS: 'DATE DEMONSTRATIVE',
      });
    }
  });

  it('gives the numbers, the dates and the text of the file with the official columns', async () => {
    const { parcels, dateColumns } = await parseShpZip(sampleFile('demo-braila-apia.zip'));
    expect(parcels.map(({ number }) => number)).toEqual(['101', '102', '103', '104', '105']);
    expect(dateColumns).toEqual(['sown_on']);
    expect(parcels[3]?.attributes).toMatchObject({ commune: 'Însurăței', sown_on: '2026-03-15' });
    expect(parcels[4]?.attributes).toMatchObject({ crop_code: 970, sown_on: null });
  });
});

describe('the projection', () => {
  it.each(Object.entries(STEREO_70_TEXTS))(
    'is the pinned Stereo 70 for: %s',
    async (_name, prj) => {
      const { parcels, crsSource } = await parse(placedFiles(IN_STEREO_70, 100, prj));
      expect(crsSource).toBe('prj');
      expect(pointsOf(parcels[0]?.geometry)[0]).toEqual(stereo70ToWgs84(IN_STEREO_70));
    },
  );

  it('is assumed to be Stereo 70 without a .prj', async () => {
    const { parcels, crsSource } = await parse(placedFiles(IN_STEREO_70, 100));
    expect(crsSource).toBe('assumed-stereo70');
    expect(pointsOf(parcels[0]?.geometry)[0]).toEqual(stereo70ToWgs84(IN_STEREO_70));
  });

  it.each([WGS84_ESRI, WGS84_OGC])('keeps the coordinates of a WGS84 file', async (prj) => {
    const { parcels, crsSource } = await parse(placedFiles(IN_DEGREES, 0.001, prj));
    expect(crsSource).toBe('prj');
    expect(pointsOf(parcels[0]?.geometry)).toEqual(square(IN_DEGREES, 0.001));
  });

  it('converts a UTM file and marks it as unverified', async () => {
    const shp = parse(placedFiles([600_000, 4_950_000], 100, UTM_35N));
    expect((await shp).crsSource).toBe('unverified-prj');
    // PROJ, as above, EPSG:32635 to EPSG:4326.
    expect(await distanceM(shp, [28.26214047, 44.69640054])).toBeLessThan(1);
  });

  it.each([
    ['ETRS89', ETRS89],
    ['Pulkovo', PULKOVO],
  ])('converts degrees in %s and marks them as unverified', async (_name, prj) => {
    const shp = parse(placedFiles(IN_DEGREES, 0.001, prj));
    expect((await shp).crsSource).toBe('unverified-prj');
    expect(await distanceM(shp, IN_DEGREES)).toBeLessThan(200);
  });

  it('does not take a system with one other parameter for Stereo 70', async () => {
    const prj = stereo70Esri('D_Pulkovo_1942_Adj_1958').replace('0.99975', '0.9996667');
    const { crsSource } = await parse(placedFiles(IN_STEREO_70, 100, prj));
    expect(crsSource).toBe('unverified-prj');
  });

  it('does not take Stereo 70 in feet for Stereo 70 in metres', async () => {
    const METRES_PER_FOOT = 0.3048;
    const prj = stereo70Esri('D_Pulkovo_1942_Adj_1958')
      .replaceAll('500000.0', String(500_000 / METRES_PER_FOOT))
      .replace('UNIT["Meter",1.0]', `UNIT["Foot",${String(METRES_PER_FOOT)}]`);
    const corner = IN_STEREO_70.map((metres) => metres / METRES_PER_FOOT);
    const shp = parse(placedFiles(corner, 300, prj));
    expect((await shp).crsSource).toBe('unverified-prj');
    expect(await distanceM(shp, stereo70ToWgs84(IN_STEREO_70))).toBeLessThan(200);
  });

  it.each([
    ['other text', 'acesta nu este un fișier .prj'],
    ['nothing', ' '],
    ['an unknown projection', stereo70Esri('D').replace('Double_Stereographic', 'Alta')],
    ['a cut-off text', stereo70Esri('D').slice(0, 150)],
  ])('stops the import when the .prj holds %s', async (_name, prj) => {
    await expectReason(parse(placedFiles(IN_STEREO_70, 100, prj)), 'prjUnreadable');
  });
});

describe('the position', () => {
  it('is refused for degrees without a .prj', async () => {
    await expectReason(parse(placedFiles(IN_DEGREES, 0.001)), 'outsideRomania');
  });

  it('is refused for metres with a WGS84 .prj', async () => {
    await expectReason(parse(placedFiles(IN_STEREO_70, 100, WGS84_ESRI)), 'outsideRomania');
  });

  it('is refused when one of two parcels is outside Romania', async () => {
    const rows = [IN_STEREO_70, [1_500_000, 340_000]].map((corner) => ({
      ring: square(corner, 100),
      attributes: { nume: 'A' },
    }));
    const files = unzipSync(buildShapefileZip('strat', rows));
    await expectReason(parse(files), 'outsideRomania');
  });

  it.each([
    ['west', [20.001, 46], [19.998, 46]],
    ['east', [29.998, 46], [30.001, 46]],
    ['south', [25, 43.501], [25, 43.498]],
    ['north', [25, 48.498], [25, 48.501]],
  ])(
    'is accepted just inside the limit in the %s, and refused outside',
    async (_side, inside, outside) => {
      const { parcels } = await parse(placedFiles(inside, 0.001, WGS84_ESRI));
      expect(parcels).toHaveLength(1);
      await expectReason(parse(placedFiles(outside, 0.001, WGS84_ESRI)), 'outsideRomania');
    },
  );

  it.each([
    ['a conversion without a result', 1e30, UTM_35N, 'outsideRomania'],
    ['a coordinate that is not a number', NaN, undefined, 'shpUnreadable'],
  ] as const)('is refused for %s', async (_name, x, prj, reason) => {
    const files = placedFiles(IN_STEREO_70, 100, prj);
    viewOf(fileOf(files, 'strat.shp')).setFloat64(100 + 8 + 48, x, true);
    await expectReason(parse(files), reason);
  });
});

describe('the layer', () => {
  const layer = layerFiles([{ nume: 'A' }]);
  const { 'strat.shp': shp, 'strat.dbf': dbf, ...others } = layer;
  if (!shp || !dbf) throw new Error('Incomplete layer');

  it.each<[string, Files, ShpImportReason]>([
    ['no .shp', { 'strat.dbf': dbf, ...others }, 'shpMissing'],
    ['no .dbf', { 'strat.shp': shp, ...others }, 'dbfMissing'],
    ['a .dbf with another name', { 'strat.shp': shp, 'alt.dbf': dbf }, 'dbfMissing'],
    ['two layers', { ...layer, 'alt.shp': shp, 'alt.dbf': dbf }, 'severalLayers'],
  ])('is refused for a ZIP with %s', async (_name, files, reason) => {
    await expectReason(parse(files), reason);
  });

  it('can be in a folder, beside the files of macOS, with extensions in capital letters', async () => {
    const { parcels, crsSource } = await parse({
      'Date/Strat.SHP': shp,
      'Date/strat.DBF': dbf,
      'Date/Strat.Prj': strToU8(stereo70Esri('D')),
      '__MACOSX/Date/._Strat.SHP': strToU8('macOS'),
      'Date/citeste.txt': strToU8('text'),
    });
    expect(parcels).toHaveLength(1);
    expect(crsSource).toBe('prj');
  });

  it.each([1, 3, 8, 11, 13, 31])('is refused for the shape type %i', async (type) => {
    const files = layerFiles([{ nume: 'A' }]);
    setShapeType(files, type);
    await expectReason(parse(files), 'noPolygons');
  });

  it('is refused when every shape is empty', async () => {
    const files = layerFiles([{ nume: 'A' }, { nume: 'B' }]);
    removeBoundary(files, 0);
    removeBoundary(files, 1);
    await expectReason(parse(files), 'noPolygons');
  });

  it('is refused without rows', async () => {
    const files = layerFiles([{ nume: 'A' }]);
    viewOf(fileOf(files, 'strat.dbf')).setUint32(4, 0, true);
    files['strat.shp'] = fileOf(files, 'strat.shp').slice(0, 100);
    await expectReason(parse(files), 'noPolygons');
  });
});

describe('a damaged file', () => {
  it('is refused when it is not a ZIP', async () => {
    const file = new File(['doar text'], 'fals.zip');
    await expectReason(parseShpZip(file), 'zipUnreadable');
    await expectReason(parseShpZip(new File([], 'gol.zip')), 'zipUnreadable');
  });

  it('is refused when the browser cannot read it', async () => {
    const file = new File(['x'], 'sters.zip');
    vi.spyOn(file, 'arrayBuffer').mockRejectedValue(new DOMException('Gone', 'NotFoundError'));
    await expectReason(parseShpZip(file), 'zipUnreadable');
  });

  it.each([
    ['in the header', 60, 'shpUnreadable'],
    ['in the last row', 100 + RECORD_BYTES + 40, 'rowCountMismatch'],
    ['between two rows', 100 + RECORD_BYTES, 'rowCountMismatch'],
  ] as const)('is refused for a .shp cut off %s', async (_name, length, reason) => {
    const files = layerFiles([{ nume: 'A' }, { nume: 'B' }]);
    files['strat.shp'] = fileOf(files, 'strat.shp').slice(0, length);
    await expectReason(parse(files), reason);
  });

  it('is refused when the .shp holds something else', async () => {
    const files = { ...layerFiles([{ nume: 'A' }]), 'strat.shp': new Uint8Array(500) };
    await expectReason(parse(files), 'shpUnreadable');
  });

  it.each([
    ['in the header', 20],
    ['in the columns', 50],
    ['in the rows', 120],
  ])('is refused for a .dbf cut off %s', async (_name, length) => {
    const files = layerFiles([{ nume: 'A' }, { nume: 'B' }]);
    files['strat.dbf'] = fileOf(files, 'strat.dbf').slice(0, length);
    await expectReason(parse(files), 'dbfUnreadable');
  });

  it('is refused for a .dbf with a longer header, which shpjs would misread', async () => {
    const files = layerFiles([{ nume: 'A' }]);
    const dbf = fileOf(files, 'strat.dbf');
    const headerBytes = viewOf(dbf).getUint16(8, true);
    const longer = new Uint8Array(dbf.length + 1);
    longer.set(dbf.slice(0, headerBytes));
    longer.set(dbf.slice(headerBytes), headerBytes + 1);
    viewOf(longer).setUint16(8, headerBytes + 1, true);
    files['strat.dbf'] = longer;
    await expectReason(parse(files), 'dbfUnreadable');
  });

  it('is refused for a .dbf whose columns do not fill the row, which shpjs would misread', async () => {
    const files = layerFiles([{ nume: 'A', nota: 'B' }]);
    fileOf(files, 'strat.dbf')[32 + 16] = 50;
    await expectReason(parse(files), 'dbfUnreadable');
  });

  it.each([
    ['fewer', 1],
    ['more', 3],
  ])('is refused for a .dbf with %s rows than shapes', async (_name, rowCount) => {
    const rows = Array.from({ length: rowCount }, () => ({ nume: 'A' }));
    const files = {
      ...layerFiles([{ nume: 'A' }, { nume: 'B' }]),
      'strat.dbf': fileOf(layerFiles(rows), 'strat.dbf'),
    };
    await expectReason(parse(files), 'rowCountMismatch');
  });
});

describe('the text', () => {
  const TEXT = 'Țăndărei, Însurăței și Șuțești';
  /** The same text in Windows-1250, which has only the letters with a cedilla. */
  const IN_WINDOWS_1250 = Uint8Array.from(
    [...'Þãndãrei, Însurãþei ºi ªuþeºti'].map((letter) => letter.charCodeAt(0)),
  );

  function windows1250Files(cpg?: string): Files {
    const files = layerFiles([{ nume: '' }], { withCpg: false });
    setCell(files, 0, 0, IN_WINDOWS_1250);
    if (cpg) files['strat.cpg'] = strToU8(cpg);
    return files;
  }
  const nameIn = async (files: Files) => (await parse(files)).parcels[0]?.attributes['nume'];

  it('is read as UTF-8 when it is valid UTF-8', async () => {
    expect(await nameIn(layerFiles([{ nume: TEXT }], { withCpg: false }))).toBe(TEXT);
  });

  it('is read as Windows-1250 when it is not valid UTF-8', async () => {
    expect(await nameIn(windows1250Files())).toBe(TEXT);
  });

  it.each(['1250', 'ANSI 1250', 'windows-1250', 'CP1250\r\n'])(
    'is read with the encoding "%s" of the .cpg',
    async (cpg) => {
      expect(await nameIn(windows1250Files(cpg))).toBe(TEXT);
      // Valid UTF-8, so only the .cpg can make it look different.
      const files = layerFiles([{ nume: TEXT }]);
      files['strat.cpg'] = strToU8(cpg);
      expect(await nameIn(files)).not.toBe(TEXT);
    },
  );

  it('ignores a .cpg with an unknown name', async () => {
    expect(await nameIn(windows1250Files('necunoscut'))).toBe(TEXT);
    const files = layerFiles([{ nume: TEXT }]);
    files['strat.cpg'] = strToU8('necunoscut');
    expect(await nameIn(files)).toBe(TEXT);
  });

  it('is still UTF-8 when the end of the column cuts a letter off', async () => {
    const files = layerFiles([{ nume: '', loc: 'Brăila' }], { withCpg: false });
    const bytes = strToU8(`${'a'.repeat(59)}ț`);
    setCell(files, 0, 0, bytes.slice(0, 60));
    const { parcels } = await parse(files);
    expect(parcels[0]?.attributes['loc']).toBe('Brăila');
    expect(parcels[0]?.attributes['nume']).toMatch(/^a{59}/);
  });

  it('keeps the letters of UTF-8 text as they are', async () => {
    expect(await nameIn(layerFiles([{ nume: 'Ştefan' }]))).toBe('Ştefan');
  });
});

describe('the values', () => {
  it.each(['Europe/Bucharest', 'America/New_York', 'Pacific/Auckland'])(
    'keep a date on its day in the time zone %s',
    async (timeZone) => {
      vi.stubEnv('TZ', timeZone);
      expect(new Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(timeZone);
      const { parcels, dateColumns } = await parse(
        layerFiles([{ data: { date: '2026-03-15' }, text: '2026-03-15' }]),
      );
      expect(parcels[0]?.attributes['data']).toBe('2026-03-15');
      expect(dateColumns).toEqual(['data']);
    },
  );

  it('are missing for a blank date, a date of zeros and a blank number', async () => {
    const files = layerFiles([{ spatii: { date: '' }, zerouri: { date: '0000-00-00' }, numar: 1 }]);
    setCell(files, 0, 2, strToU8(' '.repeat(12)));
    const { parcels, dateColumns } = await parse(files);
    expect(parcels[0]?.attributes).toEqual({ spatii: null, zerouri: null, numar: null });
    expect(dateColumns).toEqual(['spatii', 'zerouri']);
  });

  it.each([
    ['20260315', '2026-03-15'],
    ['20240229', '2024-02-29'],
    ['20260229', null],
    ['20260231', null],
    ['20260000', null],
    ['2026 315', null],
    ['202603', null],
    ['2026-03', null],
    // The preview would show 15.03.26, which looks right.
    ['00260315', null],
    ['18991231', null],
    ['19000101', '1900-01-01'],
  ])('read the date cell "%s" as %s', async (cell, expected) => {
    const files = layerFiles([{ data: { date: '' } }]);
    setCell(files, 0, 0, strToU8(cell));
    const { parcels, dateColumns } = await parse(files);
    expect(parcels[0]?.attributes).toEqual({ data: expected });
    expect(dateColumns).toEqual(['data']);
  });

  it.each([
    ['12.5', 12.5],
    ['-0.25', -0.25],
    ['1.5e+3', 1500],
    ['12,5', null],
    ['12 5', null],
    ['12ha', null],
    ['0x1F', null],
    ['************', null],
  ])('read the number cell "%s" as %s', async (cell, expected) => {
    for (const type of ['N', 'F']) {
      const files = layerFiles([{ numar: 1 }]);
      setColumnType(files, 0, type);
      setCell(files, 0, 0, strToU8(cell.padStart(12)));
      expect((await parse(files)).parcels[0]?.attributes).toEqual({ numar: expected });
    }
  });

  it('read a yes or no column', async () => {
    const files = layerFiles([{ irigat: 'T' }, { irigat: 'F' }]);
    setColumnType(files, 0, 'L');
    const { parcels } = await parse(files);
    expect(parcels.map(({ attributes }) => attributes['irigat'])).toEqual([true, false]);
  });

  it('give the row number for a parcel without a number', async () => {
    const files = layerFiles([{ parcel_nr: 12 }, { parcel_nr: 13 }, { parcel_nr: 14 }]);
    setCell(files, 1, 0, strToU8(' '.repeat(12)));
    const { parcels } = await parse(files);
    expect(parcels.map(({ number }) => number)).toEqual(['12', '2', '14']);
  });

  it('give the parcel number also from a text column', async () => {
    const { parcels } = await parse(layerFiles([{ parcel_nr: '7a' }, { parcel_nr: '' }]));
    expect(parcels.map(({ number }) => number)).toEqual(['7a', '2']);
  });

  it('give the parcel number from a column name in capital letters', async () => {
    const { parcels } = await parse(layerFiles([{ PARCEL_NR: 12 }, { PARCEL_NR: 14 }]));
    expect(parcels.map(({ number }) => number)).toEqual(['12', '14']);
    expect(parcels[0]?.attributes).toEqual({ PARCEL_NR: 12 });
  });
});

describe('the boundaries', () => {
  it('leave out a row without one, together with its attributes', async () => {
    const files = layerFiles([{ nume: 'A' }, { nume: 'B' }, { nume: 'C' }]);
    removeBoundary(files, 1);
    const { parcels, skippedRows } = await parse(files);
    expect(skippedRows).toBe(1);
    expect(parcels.map(({ number, attributes }) => [number, attributes['nume']])).toEqual([
      ['1', 'A'],
      ['3', 'C'],
    ]);
    const [x = 0, y = 0] = IN_STEREO_70;
    expect(pointsOf(parcels[1]?.geometry)[0]).toEqual(stereo70ToWgs84([x + 400, y]));
  });

  it('leave out a row whose record has no points', async () => {
    const files = layerFiles([{ nume: 'A' }, { nume: 'B' }, { nume: 'C' }]);
    viewOf(fileOf(files, 'strat.shp')).setInt32(100 + RECORD_BYTES + 48, 0, true);
    const { parcels, skippedRows } = await parse(files);
    expect(skippedRows).toBe(1);
    expect(parcels.map(({ number }) => number)).toEqual(['1', '3']);
  });

  it('are refused when the only ring has three points', async () => {
    const files = layerFiles([{ nume: 'A' }]);
    files['strat.shp'] = buildShp([square(IN_STEREO_70, 100).slice(0, 3)]);
    await expectReason(parse(files), 'noPolygons');
  });

  it('are the same in a PolygonM file', async () => {
    const files = layerFiles([{ nume: 'A' }]);
    const rings = [square(IN_STEREO_70, 100)];
    const plain = await parse({ ...files, 'strat.shp': buildShp(rings) });
    const measured = await parse({ ...files, 'strat.shp': buildShp(rings, 25) });
    expect(measured.parcels).toEqual(plain.parcels);
  });

  it('are refused when shpjs drops a part that runs in the opposite direction', async () => {
    const files = layerFiles([{ nume: 'A' }]);
    files['strat.shp'] = buildShp([
      square(IN_STEREO_70, 100),
      square([600_500, 340_000], 50).toReversed(),
    ]);
    await expectReason(parse(files), 'shpUnreadable');
  });

  it('have no heights and no box of the file', async () => {
    const files = layerFiles([{ nume: 'A' }]);
    files['strat.shp'] = buildShp([square(IN_STEREO_70, 100)], 15);
    const { parcels } = await parse(files);
    expect(parcels[0]?.geometry).toEqual({
      type: 'Polygon',
      coordinates: [square(IN_STEREO_70, 100).map(stereo70ToWgs84)],
    });
  });

  it('keep several parts and a hole', async () => {
    const hole = square([600_020, 340_020], 10).toReversed();
    const rings = [square(IN_STEREO_70, 100), hole, square([600_500, 340_000], 50)];
    const files = layerFiles([{ nume: 'A' }]);
    files['strat.shp'] = buildShp(rings);
    const { parcels } = await parse(files);
    const [first, second, third] = rings.map((ring) => ring.map(stereo70ToWgs84));
    expect(parcels[0]?.geometry).toEqual({
      type: 'MultiPolygon',
      coordinates: [[first, second], [third]],
    });
  });
});
