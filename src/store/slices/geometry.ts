import { NotImplementedError } from '@/lib/errors';
import { requireParcelAccess } from '../guards';
import type { GeometrySlice, SliceCreator } from '../types';

// Each action calls requireParcelAccess(get(), parcelId, 'parcels.editBoundary') before any change.
export const createGeometrySlice: SliceCreator<GeometrySlice> = (set, get) => ({
  // Writes geometryModified only; geometryOriginal never changes (INV-2).
  saveBoundary: (parcelId, geometry) => {
    const state = get();
    const edited = requireParcelAccess(state, parcelId, 'parcels.editBoundary');
    set({
      data: {
        ...state.data,
        parcels: state.data.parcels.map((parcel) =>
          parcel === edited ? { ...parcel, geometryModified: geometry } : parcel,
        ),
      },
    });
  },
  /* v8 ignore start -- stub: remove this pair with the story that implements the action. */
  // TODO(3.2)
  resetBoundary: () => {
    throw new NotImplementedError('3.2');
  },
  /* v8 ignore stop */
});
