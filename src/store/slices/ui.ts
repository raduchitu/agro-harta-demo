import { currentUser } from '../guards';
import { filterParcels, scopeData } from '../scope';
import type { ParcelFilters, SliceCreator, UiSlice } from '../types';

export const NO_PARCEL_FILTERS: ParcelFilters = {
  search: '',
  county: null,
  crop: null,
  provider: null,
  status: null,
  insurance: null,
};

export const createUiSlice: SliceCreator<UiSlice> = (set, get) => ({
  selectedParcelId: null,
  selectedBlockId: null,
  clientFilter: null,
  parcelFilters: NO_PARCEL_FILTERS,
  visibleLayers: { physicalBlocks: true, parcels: true, insurance: false },
  boundaryEditOpen: false,
  unsavedForms: [],
  waitingAction: null,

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
    const state = get();
    const parcels = filterParcels(scopeData(state.data, currentUser(state)), filter);
    const keepsParcel = parcels.some(({ id }) => id === state.selectedParcelId);
    // A parcel that the filter takes off the map cannot stay selected.
    const nextParcelId = keepsParcel ? state.selectedParcelId : null;
    state.askBeforeDiscard(nextParcelId, () => {
      set({ clientFilter: filter, selectedParcelId: nextParcelId });
    });
  },
  setParcelFilters: (filters) => {
    set((state) => ({ parcelFilters: { ...state.parcelFilters, ...filters } }));
  },
  setLayerVisible: (layer, visible) => {
    const { selectedParcelId, askBeforeDiscard } = get();
    // Hidden blocks and parcels cannot stay selected.
    const nextParcelId = layer === 'parcels' && !visible ? null : selectedParcelId;
    askBeforeDiscard(nextParcelId, () => {
      set((state) => ({
        visibleLayers: { ...state.visibleLayers, [layer]: visible },
        selectedParcelId: nextParcelId,
        ...(layer === 'physicalBlocks' && !visible ? { selectedBlockId: null } : {}),
      }));
    });
  },
  setBoundaryEditOpen: (open) => {
    set({ boundaryEditOpen: open });
  },
  setFormUnsaved: (form, unsaved) => {
    const { unsavedForms } = get();
    if (unsavedForms.includes(form) === unsaved) return;
    set({
      unsavedForms: unsaved ? [...unsavedForms, form] : unsavedForms.filter((id) => id !== form),
    });
  },
  askBeforeDiscard: (nextParcelId, action) => {
    const { unsavedForms, selectedParcelId } = get();
    if (unsavedForms.length === 0 || nextParcelId === selectedParcelId) action();
    else set({ waitingAction: action });
  },
  answerDiscard: (discard) => {
    const { waitingAction } = get();
    if (!discard) {
      set({ waitingAction: null });
      return;
    }
    // Cleared first, so that the action does not ask again.
    set({ waitingAction: null, unsavedForms: [] });
    waitingAction?.();
  },
});
