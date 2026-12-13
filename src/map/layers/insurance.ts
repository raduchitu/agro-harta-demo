import type { CoverageStatus, Parcel } from '@/domain/types';
import { NotImplementedError } from '@/lib/errors';
import type { PolygonLayer } from '../adapter';

// TODO(2.5): green, red and orange by status, over effectiveGeometry.
export function insuranceLayer(
  _parcels: Parcel[],
  _statusOf: (parcel: Parcel) => CoverageStatus,
  _visible: boolean,
): PolygonLayer {
  throw new NotImplementedError('2.5');
}
