import type { AreaGeometry } from '@/domain/types';
import { NotImplementedError } from '@/lib/errors';

export interface AreaDiff {
  originalHa: number;
  modifiedHa: number;
  /** Positive when the parcel grew. */
  differenceHa: number;
  /** Land inside the modified boundary only. */
  added: AreaGeometry | null;
  /** Land inside the original boundary only. */
  removed: AreaGeometry | null;
}

/* v8 ignore start -- stub: remove this pair with the story that implements the file. */
// TODO(3.3): use @turf/difference in both directions and areaHa for the figures.
export function areaDiff(_original: AreaGeometry, _modified: AreaGeometry): AreaDiff {
  throw new NotImplementedError('3.3');
}
/* v8 ignore stop */
