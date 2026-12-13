import { NotImplementedError } from '@/lib/errors';
import type { GeometrySlice, SliceCreator } from '../types';

// Each action starts with requireParcelAccess(get(), parcelId, 'parcels.editBoundary').
/* v8 ignore start -- stub: remove this pair with the story that implements the file. */
export const createGeometrySlice: SliceCreator<GeometrySlice> = () => ({
  // TODO(3.1): write geometryModified only; geometryOriginal never changes (INV-2).
  saveBoundary: () => {
    throw new NotImplementedError('3.1');
  },
  // TODO(3.2)
  resetBoundary: () => {
    throw new NotImplementedError('3.2');
  },
});
/* v8 ignore stop */
