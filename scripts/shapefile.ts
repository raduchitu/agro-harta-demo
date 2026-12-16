/** Minimal writer for polygon shapefiles, enough for the demo samples. */
import { strToU8, zipSync } from 'fflate';

/** A value of a date column: `YYYY-MM-DD`, or `''` for a blank one. */
export interface DateValue {
  date: string;
}

type CellValue = string | number | DateValue;

export interface ShapefileRow {
  /** One closed ring, clockwise, in the units of the projection. */
  ring: [number, number][];
  /** The first row decides the type of each column. */
  attributes: Record<string, CellValue>;
}

export interface ShapefileOptions {
  /** Without it, the zip has no `.prj`. */
  prj?: string | undefined;
  /** The text is always UTF-8. Without the `.cpg`, a reader has to find that out. */
  withCpg?: boolean;
}

interface Field {
  name: string;
  type: 'C' | 'N' | 'D';
  length: number;
  decimals: number;
}

const SHAPE_POLYGON = 5;
const FILE_HEADER_BYTES = 100;
const RECORD_HEADER_BYTES = 8;
/** Shape type, bounding box, part count, point count, first part index. */
const POLYGON_FIXED_BYTES = 4 + 32 + 4 + 4 + 4;
const POINT_BYTES = 16;
const MAX_FIELD_NAME = 10;

function boundsOf(points: [number, number][]): [number, number, number, number] {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function writeHeader(
  view: DataView,
  fileBytes: number,
  bounds: [number, number, number, number],
): void {
  view.setInt32(0, 9994);
  view.setInt32(24, fileBytes / 2);
  view.setInt32(28, 1000, true);
  view.setInt32(32, SHAPE_POLYGON, true);
  bounds.forEach((value, index) => {
    view.setFloat64(36 + index * 8, value, true);
  });
}

function buildShpAndShx(rows: ShapefileRow[]): { shp: Uint8Array; shx: Uint8Array } {
  const contentBytes = rows.map(({ ring }) => POLYGON_FIXED_BYTES + ring.length * POINT_BYTES);
  const shpBytes = contentBytes.reduce(
    (total, bytes) => total + RECORD_HEADER_BYTES + bytes,
    FILE_HEADER_BYTES,
  );
  const shxBytes = FILE_HEADER_BYTES + rows.length * RECORD_HEADER_BYTES;
  const shp = new DataView(new ArrayBuffer(shpBytes));
  const shx = new DataView(new ArrayBuffer(shxBytes));
  const bounds = boundsOf(rows.flatMap(({ ring }) => ring));
  writeHeader(shp, shpBytes, bounds);
  writeHeader(shx, shxBytes, bounds);

  let offset = FILE_HEADER_BYTES;
  rows.forEach(({ ring }, index) => {
    const bytes = contentBytes[index] ?? 0;
    const indexOffset = FILE_HEADER_BYTES + index * RECORD_HEADER_BYTES;
    shx.setInt32(indexOffset, offset / 2);
    shx.setInt32(indexOffset + 4, bytes / 2);
    shp.setInt32(offset, index + 1);
    shp.setInt32(offset + 4, bytes / 2);
    offset += RECORD_HEADER_BYTES;

    shp.setInt32(offset, SHAPE_POLYGON, true);
    boundsOf(ring).forEach((value, axis) => {
      shp.setFloat64(offset + 4 + axis * 8, value, true);
    });
    shp.setInt32(offset + 36, 1, true);
    shp.setInt32(offset + 40, ring.length, true);
    shp.setInt32(offset + 44, 0, true);
    ring.forEach(([x, y], point) => {
      const at = offset + POLYGON_FIXED_BYTES + point * POINT_BYTES;
      shp.setFloat64(at, x, true);
      shp.setFloat64(at + 8, y, true);
    });
    offset += bytes;
  });
  return { shp: new Uint8Array(shp.buffer), shx: new Uint8Array(shx.buffer) };
}

function fieldsOf(rows: ShapefileRow[]): Field[] {
  return Object.entries(rows[0]?.attributes ?? {}).map(([name, value]) => {
    if (name.length > MAX_FIELD_NAME) throw new Error(`DBF field name is too long: ${name}`);
    if (typeof value === 'number') return { name, type: 'N', length: 12, decimals: 2 };
    return typeof value === 'string'
      ? { name, type: 'C', length: 60, decimals: 0 }
      : { name, type: 'D', length: 8, decimals: 0 };
  });
}

function cellText(value: CellValue | undefined, field: Field): string {
  if (typeof value === 'number') return value.toFixed(field.decimals).padStart(field.length);
  return typeof value === 'object' ? value.date.replaceAll('-', '') : (value ?? '');
}

function encodeValue(value: CellValue | undefined, field: Field): Uint8Array {
  const bytes = strToU8(cellText(value, field));
  if (bytes.length > field.length) throw new Error(`Value is too long for ${field.name}`);
  const padded = new Uint8Array(field.length).fill(0x20);
  padded.set(bytes);
  return padded;
}

function buildDbf(rows: ShapefileRow[]): Uint8Array {
  const fields = fieldsOf(rows);
  const headerBytes = 32 + fields.length * 32 + 1;
  const recordBytes = 1 + fields.reduce((total, { length }) => total + length, 0);
  const bytes = new Uint8Array(headerBytes + rows.length * recordBytes + 1);
  const view = new DataView(bytes.buffer);
  bytes.set([0x03, 126, 1, 1]); // dBASE III, last update 2026-01-01: fixed, so output is repeatable.
  view.setUint32(4, rows.length, true);
  view.setUint16(8, headerBytes, true);
  view.setUint16(10, recordBytes, true);
  fields.forEach((field, index) => {
    const at = 32 + index * 32;
    bytes.set(strToU8(field.name), at);
    bytes[at + 11] = field.type.charCodeAt(0);
    bytes[at + 16] = field.length;
    bytes[at + 17] = field.decimals;
  });
  bytes[headerBytes - 1] = 0x0d;
  rows.forEach((row, index) => {
    let at = headerBytes + index * recordBytes;
    bytes[at++] = 0x20; // "Not deleted" flag.
    for (const field of fields) {
      bytes.set(encodeValue(row.attributes[field.name], field), at);
      at += field.length;
    }
  });
  bytes[bytes.length - 1] = 0x1a;
  return bytes;
}

/** Returns a zip with `.shp`, `.shx` and `.dbf`, and with `.cpg` and `.prj` as the options say. */
export function buildShapefileZip(
  name: string,
  rows: ShapefileRow[],
  { prj, withCpg = true }: ShapefileOptions = {},
): Uint8Array {
  const { shp, shx } = buildShpAndShx(rows);
  return zipSync(
    {
      [`${name}.shp`]: shp,
      [`${name}.shx`]: shx,
      [`${name}.dbf`]: buildDbf(rows),
      ...(withCpg ? { [`${name}.cpg`]: strToU8('UTF-8') } : {}),
      ...(prj ? { [`${name}.prj`]: strToU8(prj) } : {}),
    },
    { mtime: new Date(2026, 0, 1) },
  );
}
