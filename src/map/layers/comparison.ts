import type { AreaGeometry } from '@/domain/types';
import type { AreaDiff } from '@/gis/areaDiff';
import { NotImplementedError } from '@/lib/errors';
import type { PolygonLayer } from '../adapter';

// TODO(3.3): comparisonOriginal (dashed outline), comparisonAdded and comparisonRemoved.
export function comparisonLayers(_original: AreaGeometry, _diff: AreaDiff): PolygonLayer[] {
  throw new NotImplementedError('3.3');
}
