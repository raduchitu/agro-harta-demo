import type { SliceCreator, UiSlice } from '../types';

export const createUiSlice: SliceCreator<UiSlice> = (set) => ({
  selectedParcelId: null,
  selectedBlockId: null,
  clientFilter: null,
  visibleLayers: { physicalBlocks: true, parcels: true, insurance: false },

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
    set({ clientFilter: filter });
  },
  setLayerVisible: (layer, visible) => {
    set((state) => ({
      visibleLayers: { ...state.visibleLayers, [layer]: visible },
      // Hidden blocks cannot stay selected.
      ...(layer === 'physicalBlocks' && !visible ? { selectedBlockId: null } : {}),
    }));
  },
});
