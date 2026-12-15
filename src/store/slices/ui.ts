import { currentUser } from '../guards';
import { filterParcels, scopeData } from '../scope';
import type { ParcelFilters, SliceCreator, UiSlice } from '../types';

export const NO_PARCEL_FILTERS: ParcelFilters = {
  search: '',
  county: null,
  crop: null,
  status: null,
};

export const createUiSlice: SliceCreator<UiSlice> = (set) => ({
  selectedParcelId: null,
  selectedBlockId: null,
  clientFilter: null,
  parcelFilters: NO_PARCEL_FILTERS,
  visibleLayers: { physicalBlocks: true, parcels: true, insurance: false },
  boundaryEditOpen: false,

  // A parcel and a block are never selected together. Clearing one leaves the other alone.
  selectParcel: (parcelId) => {
    set(
      parcelId === null
        ? { selectedParcelId: null }
        : { selectedParcelId: parcelId, selectedBlockId: null },
    );
  },
  selectBlock: (blockId) => {
    set(
      blockId === null
        ? { selectedBlockId: null }
        : { selectedBlockId: blockId, selectedParcelId: null },
    );
  },
  setClientFilter: (filter) => {
    set((state) => {
      const parcels = filterParcels(scopeData(state.data, currentUser(state)), filter);
      const keepsParcel = parcels.some(({ id }) => id === state.selectedParcelId);
      // A parcel that the filter takes off the map cannot stay selected.
      return { clientFilter: filter, ...(keepsParcel ? {} : { selectedParcelId: null }) };
    });
  },
  setParcelFilters: (filters) => {
    set((state) => ({ parcelFilters: { ...state.parcelFilters, ...filters } }));
  },
  setLayerVisible: (layer, visible) => {
    set((state) => ({
      visibleLayers: { ...state.visibleLayers, [layer]: visible },
      // Hidden blocks and parcels cannot stay selected.
      ...(layer === 'physicalBlocks' && !visible ? { selectedBlockId: null } : {}),
      ...(layer === 'parcels' && !visible ? { selectedParcelId: null } : {}),
    }));
  },
  setBoundaryEditOpen: (open) => {
    set({ boundaryEditOpen: open });
  },
});
