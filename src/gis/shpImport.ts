import type { AreaGeometry, AttributeValue, CrsSource } from '@/domain/types';
import { NotImplementedError } from '@/lib/errors';

export interface ParsedParcel {
  geometry: AreaGeometry;
  attributes: Record<string, AttributeValue>;
}

export interface ParsedShp {
  fileName: string;
  crsSource: CrsSource;
  /** Messages for the user, for example that Stereo 70 was assumed. */
  warnings: string[];
  parcels: ParsedParcel[];
}

/* v8 ignore start -- stub: remove this pair with the story that implements the file. */
/** The file cannot be imported. The message is shown to the user. */
export class ShpImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ShpImportError';
  }
}

/**
 * Reads a zipped shapefile and returns parcels in WGS84. It does not touch the store.
 *
 * TODO(4.3): unzip with fflate; parse with the shpjs `parseShp` and `parseDbf` functions
 * WITHOUT passing the `.prj`; classify the `.prj` as the AD-6 table says; project with
 * `stereo70ToWgs84`. Sample input: public/samples/*.zip.
 */
export async function parseShpZip(_file: File): Promise<ParsedShp> {
  throw new NotImplementedError('4.3');
}
/* v8 ignore stop */
