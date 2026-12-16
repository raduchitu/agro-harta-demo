/**
 * Reads a zipped shapefile into parcels in WGS84 (AD-6, AD-13). It knows no texts and no store:
 * it reports reasons and counts, and the import screen makes the messages.
 */
import { unzipSync } from 'fflate';
import type { Position } from 'geojson';
import proj4 from 'proj4';
import { parseDbf, parseShp } from 'shpjs';
import type { AreaGeometry, AttributeValue, CrsSource, IsoDate } from '@/domain/types';
import { stereo70ToWgs84 } from './projection';

export interface ParsedParcel {
  /** The parcel number from the file, or the number of the row when the file has none. */
  number: string;
  geometry: AreaGeometry;
  attributes: Record<string, AttributeValue>;
}

export interface ParsedShp {
  fileName: string;
  crsSource: CrsSource;
  /** Rows without a boundary. They are not in `parcels`. */
  skippedRows: number;
  /** The date columns. Their values are ISO dates, which a text column can hold too. */
  dateColumns: string[];
  parcels: ParsedParcel[];
}

export type ShpImportReason =
  | 'zipUnreadable'
  | 'shpMissing'
  | 'dbfMissing'
  | 'severalLayers'
  | 'noPolygons'
  | 'shpUnreadable'
  | 'dbfUnreadable'
  | 'prjUnreadable'
  | 'rowCountMismatch'
  | 'outsideRomania';

/** The file cannot be imported. The import screen shows a message for the reason. */
export class ShpImportError extends Error {
  readonly reason: ShpImportReason;

  constructor(reason: ShpImportReason, options?: ErrorOptions) {
    super(`Cannot import the file: ${reason}`, options);
    this.name = 'ShpImportError';
    this.reason = reason;
  }
}

/** Any error in `read`, also a text that proj4 throws, means that this file cannot be read. */
function attempt<T>(reason: ShpImportReason, read: () => T): T {
  try {
    return read();
  } catch (error) {
    throw error instanceof ShpImportError ? error : new ShpImportError(reason, { cause: error });
  }
}

const viewOf = (bytes: Uint8Array): DataView =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/** What shpjs accepts: the bytes of one file, without the rest of the buffer around them. */
const bufferOf = (bytes: Uint8Array): ArrayBuffer => bytes.slice().buffer;

// --- The files of the layer --------------------------------------------------

const LAYER_FILE = /\.(shp|dbf|prj|cpg)$/i;
/** macOS adds this folder, with a second file for each real one. */
const MACOS_FOLDER = '__MACOSX';

interface LayerFiles {
  shp: Uint8Array;
  dbf: Uint8Array;
  prj: Uint8Array | undefined;
  cpg: Uint8Array | undefined;
}

function readZip(zip: Uint8Array): LayerFiles {
  const files = Object.entries(
    attempt('zipUnreadable', () =>
      unzipSync(zip, {
        filter: ({ name }) => LAYER_FILE.test(name) && !name.split('/').includes(MACOS_FOLDER),
      }),
    ),
  ).map(([name, bytes]) => ({ name: name.toLowerCase(), bytes }));

  const [layer, ...otherLayers] = files.filter(({ name }) => name.endsWith('.shp'));
  if (!layer) throw new ShpImportError('shpMissing');
  if (otherLayers.length > 0) throw new ShpImportError('severalLayers');

  const baseName = layer.name.slice(0, -'.shp'.length);
  const sibling = (extension: string): Uint8Array | undefined =>
    files.find(({ name }) => name === baseName + extension)?.bytes;
  const dbf = sibling('.dbf');
  if (!dbf) throw new ShpImportError('dbfMissing');
  return { shp: layer.bytes, dbf, prj: sibling('.prj'), cpg: sibling('.cpg') };
}

// --- .shp --------------------------------------------------------------------

const SHP_FILE_CODE = 9994;
const SHP_TYPE_OFFSET = 32;
const SHP_HEADER_BYTES = 100;
const SHP_RECORD_HEADER_BYTES = 8;
/** In a polygon record: after the shape type, the box and the number of parts. */
const POINT_COUNT_OFFSET = 40;
/** Polygon, PolygonZ and PolygonM. shpjs reads a multipatch (31) as points, without an error. */
const POLYGON_TYPES = [5, 15, 25];
/** A closed ring repeats its first point. */
const MIN_RING_POINTS = 4;

function isBoundary(geometry: AreaGeometry | null): geometry is AreaGeometry {
  if (!geometry) return false;
  const rings = geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat();
  return rings.some((ring) => ring.length >= MIN_RING_POINTS);
}

/** The number of points in each record, read the way shpjs walks through the file. */
function recordPointCounts(view: DataView): number[] {
  const counts: number[] = [];
  let at = SHP_HEADER_BYTES;
  while (at + SHP_RECORD_HEADER_BYTES <= view.byteLength) {
    const contentBytes = view.getInt32(at + 4) * 2;
    const content = at + SHP_RECORD_HEADER_BYTES;
    // A record that the end of the file cuts off.
    if (content + contentBytes > view.byteLength) break;
    const isEmpty = contentBytes === 0 || view.getInt32(content, true) === 0;
    counts.push(isEmpty ? 0 : view.getInt32(content + POINT_COUNT_OFFSET, true));
    at = content + contentBytes;
  }
  return counts;
}

function pointCount(geometry: AreaGeometry | null): number {
  if (!geometry) return 0;
  const rings = geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat();
  return rings.reduce((total, ring) => total + ring.length, 0);
}

/** One entry per row, in the coordinates of the file. `null` is a row without a boundary. */
function readShapes(shp: Uint8Array): (AreaGeometry | null)[] {
  return attempt('shpUnreadable', () => {
    const view = viewOf(shp);
    if (view.getInt32(0) !== SHP_FILE_CODE) throw new Error('Not a .shp file');
    if (!POLYGON_TYPES.includes(view.getInt32(SHP_TYPE_OFFSET, true))) {
      throw new ShpImportError('noPolygons');
    }
    // No projection is passed, so shpjs leaves the coordinates alone (AD-6).
    const shapes = parseShp(bufferOf(shp)) as (AreaGeometry | null)[];
    // Without an error, shpjs drops a part whose points run in the opposite direction to the others.
    const counts = recordPointCounts(view);
    if (shapes.some((shape, index) => pointCount(shape) !== counts[index])) {
      throw new Error('shpjs dropped a part of a parcel');
    }
    return shapes.map((shape) => (isBoundary(shape) ? shape : null));
  });
}

// --- .dbf --------------------------------------------------------------------

/** The size of the file header, and of the description of each column after it. */
const DBF_BLOCK_BYTES = 32;
/** In the description of a column, after its name. */
const DBF_TYPE_OFFSET = 11;
const DBF_HEADER_END = 0x0d;

interface DbfLayout {
  headerBytes: number;
  rowCount: number;
  rowBytes: number;
  columns: { type: string; length: number }[];
}

/** Throws for a file that shpjs would misread without an error. */
function readDbfLayout(dbf: Uint8Array): DbfLayout {
  const view = viewOf(dbf);
  const columns: DbfLayout['columns'] = [];
  let at = DBF_BLOCK_BYTES;
  while (view.getUint8(at) !== DBF_HEADER_END) {
    columns.push({
      type: String.fromCharCode(view.getUint8(at + DBF_TYPE_OFFSET)),
      length: view.getUint8(at + 16),
    });
    at += DBF_BLOCK_BYTES;
  }
  const layout: DbfLayout = {
    headerBytes: view.getUint16(8, true),
    rowCount: view.getUint32(4, true),
    rowBytes: view.getUint16(10, true),
    columns,
  };
  // shpjs assumes that the rows start right after the end mark of the columns.
  if (layout.headerBytes !== at + 1) throw new Error('Unexpected header length');
  // Each row starts with a byte that marks it as deleted or not.
  const columnBytes = columns.reduce((total, { length }) => total + length, 0);
  if (layout.rowBytes !== 1 + columnBytes) throw new Error('Unexpected row length');
  if (dbf.length < layout.headerBytes + layout.rowCount * layout.rowBytes) {
    throw new Error('The file is cut off');
  }
  return layout;
}

const WINDOWS_1250 = 'windows-1250';

/** The encoding that a `.cpg` names, also as `1250` or `ANSI 1250`. */
function namedEncoding(cpg: Uint8Array): string | undefined {
  const name = new TextDecoder().decode(cpg).trim();
  const codePage = /^(?:ANSI\s*)?(\d+)$/i.exec(name)?.[1];
  for (const label of codePage ? [name, `windows-${codePage}`] : [name]) {
    try {
      return new TextDecoder(label).encoding;
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
  }
  return undefined;
}

/** Looks at the text columns only, because the header and the row counts are binary. */
function isTextUtf8(
  dbf: Uint8Array,
  { headerBytes, rowCount, rowBytes, columns }: DbfLayout,
): boolean {
  for (let row = 0; row < rowCount; row += 1) {
    let at = headerBytes + row * rowBytes + 1;
    for (const { type, length } of columns) {
      if (type === 'C') {
        try {
          // `stream` accepts a letter that the end of the column cuts off.
          new TextDecoder('utf-8', { fatal: true }).decode(dbf.subarray(at, at + length), {
            stream: true,
          });
        } catch (error) {
          if (error instanceof TypeError) return false;
          throw error;
        }
      }
      at += length;
    }
  }
  return true;
}

/** Windows-1250 has only the letters with a cedilla; Romanian uses a comma. */
const COMMA_LETTERS: Record<string, string> = { ş: 'ș', ţ: 'ț', Ş: 'Ș', Ţ: 'Ț' };

/**
 * An older date is a typing error, such as the year 0026, which the preview would show as 26
 * (Radu, 2026-12-16). Not 2000 as in the forms: a file can hold a real date from before then.
 */
const EARLIEST_DATE: IsoDate = '1900-01-01';

/** `null` for a blank, zero or too early date, or a day not in the calendar, such as 31 February. */
function toIsoDate(text: string): IsoDate | null {
  if (!/^\d{8}$/.test(text)) return null;
  const isoDate = `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6)}`;
  const date = new Date(`${isoDate}T00:00:00Z`);
  // `Date` moves 31 February to March, so compare the result with the file.
  const isRealDay = !Number.isNaN(date.getTime()) && date.toISOString().startsWith(isoDate);
  return isRealDay && isoDate >= EARLIEST_DATE ? isoDate : null;
}

const DBF_NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

function toNumber(text: string): number | null {
  const number = DBF_NUMBER.test(text) ? Number(text) : NaN;
  return Number.isFinite(number) ? number : null;
}

function toAttribute(value: unknown, type: string | undefined, encoding: string): AttributeValue {
  if (typeof value === 'boolean') return value;
  const text = String(value);
  if (type === 'D') return toIsoDate(text);
  if (type === 'N' || type === 'F') return toNumber(text);
  return encoding === WINDOWS_1250
    ? text.replace(/[şţŞŢ]/g, (letter) => COMMA_LETTERS[letter] ?? letter)
    : text;
}

/** shpjs reads `20260231` as 3 March and `12,5` as 12. As text columns, it leaves them alone. */
const STRICT_TYPES = ['D', 'N', 'F'];

function withStrictColumnsAsText(dbf: Uint8Array, { columns }: DbfLayout): ArrayBuffer {
  const copy = dbf.slice();
  columns.forEach(({ type }, index) => {
    if (STRICT_TYPES.includes(type)) {
      copy[DBF_BLOCK_BYTES * (index + 1) + DBF_TYPE_OFFSET] = 'C'.charCodeAt(0);
    }
  });
  return copy.buffer;
}

/** The type of each column by its name, with the name exactly as shpjs reads it. */
function columnTypes(dbf: Uint8Array, { columns }: DbfLayout, encoding: string) {
  const decoder = new TextDecoder(encoding);
  return new Map(
    columns.map(({ type }, index) => {
      const at = DBF_BLOCK_BYTES * (index + 1);
      const name = decoder.decode(dbf.subarray(at, at + DBF_TYPE_OFFSET));
      return [name.replaceAll('\0', '').trim(), type];
    }),
  );
}

interface DbfTable {
  dateColumns: string[];
  rows: ParsedParcel['attributes'][];
}

function readTable({ dbf, cpg }: LayerFiles): DbfTable {
  return attempt('dbfUnreadable', () => {
    const layout = readDbfLayout(dbf);
    const encoding =
      (cpg && namedEncoding(cpg)) ?? (isTextUtf8(dbf, layout) ? 'utf-8' : WINDOWS_1250);
    const types = columnTypes(dbf, layout, encoding);
    const rows = parseDbf(withStrictColumnsAsText(dbf, layout), new TextEncoder().encode(encoding));
    return {
      dateColumns: [...types].filter(([, type]) => type === 'D').map(([name]) => name),
      rows: rows.map((row) =>
        Object.fromEntries(
          Object.entries(row ?? {}).map(([name, value]) => [
            name,
            toAttribute(value, types.get(name), encoding),
          ]),
        ),
      ),
    };
  });
}

/** See AD-13. Some programs write column names in capital letters (Radu, 2026-12-16). */
const NUMBER_COLUMN = 'parcel_nr';

function parcelNumber(attributes: ParsedParcel['attributes'], rowNumber: number): string {
  const column = Object.keys(attributes).find((name) => name.toLowerCase() === NUMBER_COLUMN);
  const number = column === undefined ? null : attributes[column];
  return String(number ?? '') || String(rowNumber);
}

// --- .prj --------------------------------------------------------------------

type ToWgs84 = (position: Position) => Position;

/** What proj4 reads from a `.prj`: angles in radians, lengths in metres. */
interface CoordinateSystem {
  projName?: string;
  datumCode?: string;
  from_greenwich?: number;
  lat0?: number;
  long0?: number;
  k0?: number;
  x0?: number;
  y0?: number;
  a?: number;
  rf?: number;
  to_meter?: number;
}

const RADIANS_PER_DEGREE = Math.PI / 180;

const isClose = (value: number | undefined, expected: number): boolean =>
  value !== undefined && Math.abs(value - expected) < 1e-9 * Math.max(1, expected);

/** By its parameters: the name of the system and of its datum differ from program to program. */
function isStereo70(system: CoordinateSystem): boolean {
  return (
    /stereographic/i.test(system.projName ?? '') &&
    isClose(system.lat0, 46 * RADIANS_PER_DEGREE) &&
    isClose(system.long0, 25 * RADIANS_PER_DEGREE) &&
    isClose(system.k0, 0.99975) &&
    isClose(system.x0, 500_000) &&
    isClose(system.y0, 500_000) &&
    // The Krasovsky ellipsoid.
    isClose(system.a, 6_378_245) &&
    isClose(system.rf, 298.3) &&
    isClose(system.to_meter, 1)
  );
}

function isGeographicWgs84({ projName, datumCode, from_greenwich }: CoordinateSystem): boolean {
  return projName === 'longlat' && datumCode?.toLowerCase() === 'wgs84' && !from_greenwich;
}

function readProjection(prj: Uint8Array | undefined): { crsSource: CrsSource; toWgs84: ToWgs84 } {
  if (!prj) return { crsSource: 'assumed-stereo70', toWgs84: stereo70ToWgs84 };
  return attempt('prjUnreadable', () => {
    // With one system, proj4 converts from WGS84 to it, so `inverse` is the way back.
    const { oProj, inverse } = proj4(new TextDecoder().decode(prj).trim());
    const system = oProj as CoordinateSystem;
    if (isStereo70(system)) return { crsSource: 'prj', toWgs84: stereo70ToWgs84 };
    if (isGeographicWgs84(system)) return { crsSource: 'prj', toWgs84: (position) => position };
    return { crsSource: 'unverified-prj', toWgs84: (position) => inverse(position) };
  });
}

// --- Position ----------------------------------------------------------------

/** In degrees. A place just across the border passes (Radu, 2026-12-16). */
const ROMANIA = { west: 20, south: 43.5, east: 30, north: 48.5 };

/** Converts one point and drops its height. Throws when the result is not in Romania. */
function placePoint([x = NaN, y = NaN]: Position, toWgs84: ToWgs84): Position {
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new ShpImportError('shpUnreadable');
  const position = attempt('prjUnreadable', () => toWgs84([x, y]));
  const [longitude = NaN, latitude = NaN] = position;
  // A conversion can also give an infinite value or `NaN`, which fails every comparison.
  const isInRomania =
    longitude >= ROMANIA.west &&
    longitude <= ROMANIA.east &&
    latitude >= ROMANIA.south &&
    latitude <= ROMANIA.north;
  if (!isInRomania) throw new ShpImportError('outsideRomania');
  return position;
}

/** A new geometry: the one from shpjs has a `bbox` in the coordinates of the file. */
function placeGeometry(geometry: AreaGeometry, toWgs84: ToWgs84): AreaGeometry {
  const placeRings = (rings: Position[][]): Position[][] =>
    rings.map((ring) => ring.map((point) => placePoint(point, toWgs84)));
  return geometry.type === 'Polygon'
    ? { type: 'Polygon', coordinates: placeRings(geometry.coordinates) }
    : { type: 'MultiPolygon', coordinates: geometry.coordinates.map(placeRings) };
}

/**
 * Reads a zipped shapefile and returns its parcels in WGS84.
 *
 * @param file - A ZIP with one polygon layer.
 * @returns The parcels, and what the user should know about the file.
 * @throws {ShpImportError} When the file cannot be read or placed. It throws nothing else.
 */
export async function parseShpZip(file: File): Promise<ParsedShp> {
  const zip = await file.arrayBuffer().catch((error: unknown) => {
    throw new ShpImportError('zipUnreadable', { cause: error });
  });
  const layer = readZip(new Uint8Array(zip));
  const shapes = readShapes(layer.shp);
  const { dateColumns, rows } = readTable(layer);
  if (shapes.length !== rows.length) throw new ShpImportError('rowCountMismatch');
  if (shapes.every((shape) => shape === null)) throw new ShpImportError('noPolygons');

  const { crsSource, toWgs84 } = readProjection(layer.prj);
  const parcels = shapes.flatMap((shape, index): ParsedParcel[] => {
    if (!shape) return [];
    const attributes = rows[index] ?? {};
    return [
      {
        number: parcelNumber(attributes, index + 1),
        geometry: placeGeometry(shape, toWgs84),
        attributes,
      },
    ];
  });
  return {
    fileName: file.name,
    crsSource,
    skippedRows: shapes.length - parcels.length,
    dateColumns,
    parcels,
  };
}
