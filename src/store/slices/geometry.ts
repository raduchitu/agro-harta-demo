import type { AreaGeometry } from '@/domain/types';
import { requireParcelAccess } from '../guards';
import type { GeometrySlice, SliceCreator } from '../types';

export const createGeometrySlice: SliceCreator<GeometrySlice> = (set, get) => {
  // Writes geometryModified only; geometryOriginal never changes (INV-2).
  const writeBoundary = (parcelId: string, geometryModified: AreaGeometry | null) => {
    const state = get();
    const edited = requireParcelAccess(state, parcelId, 'parcels.editBoundary');
    set({
      data: {
        ...state.data,
        parcels: state.data.parcels.map((parcel) =>
          parcel === edited ? { ...parcel, geometryModified } : parcel,
        ),
      },
    });
  };
  return {
    saveBoundary: writeBoundary,
    resetBoundary: (parcelId) => {
      writeBoundary(parcelId, null);
    },
  };
};
