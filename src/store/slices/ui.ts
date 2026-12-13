import type { SliceCreator, UiSlice } from '../types';

export const createUiSlice: SliceCreator<UiSlice> = (set) => ({
  selectedParcelId: null,
  selectedBlockId: null,
  clientFilter: null,
  visibleLayers: { physicalBlocks: true, parcels: true, insurance: false },

  // Setters only. The controls that call them belong to stories 1.2 to 1.5.
  selectParcel: (parcelId) => {
    set({ selectedParcelId: parcelId });
  },
  selectBlock: (blockId) => {
    set({ selectedBlockId: blockId });
  },
  setClientFilter: (filter) => {
    set({ clientFilter: filter });
  },
  setLayerVisible: (layer, visible) => {
    set((state) => ({ visibleLayers: { ...state.visibleLayers, [layer]: visible } }));
  },
});
