import { AccessDeniedError } from '@/auth/permissions';
import type { Crop } from '@/domain/types';
import { NotImplementedError } from '@/lib/errors';
import { newId } from '@/lib/ids';
import { requireParcelAccess } from '../guards';
import type { RecordsSlice, SliceCreator } from '../types';

// Each action starts with requireParcelAccess(get(), parcelId, 'parcels.editRecords').
export const createRecordsSlice: SliceCreator<RecordsSlice> = (set, get) => ({
  saveCrop: (draft) => {
    const state = get();
    requireParcelAccess(state, draft.parcelId, 'parcels.editRecords');
    const { crops } = state.data;
    // An unknown id and the id of another parcel give the same error, so ids cannot be probed.
    if (
      draft.id !== undefined &&
      !crops.some(({ id, parcelId }) => id === draft.id && parcelId === draft.parcelId)
    ) {
      throw new AccessDeniedError('crop of another parcel');
    }
    // Not the id but the season and the kind decide what is replaced: at most one crop of each.
    const isReplaced = (crop: Crop) =>
      crop.parcelId === draft.parcelId &&
      crop.seasonYear === draft.seasonYear &&
      crop.kind === draft.kind;
    const saved: Crop = { ...draft, id: crops.find(isReplaced)?.id ?? newId('crop') };
    set({ data: { ...state.data, crops: [...crops.filter((crop) => !isReplaced(crop)), saved] } });
  },
  /* v8 ignore start -- stubs: remove this pair with the stories that implement them. */
  // TODO(2.3)
  saveTreatment: () => {
    throw new NotImplementedError('2.3');
  },
  // TODO(2.3)
  deleteTreatment: () => {
    throw new NotImplementedError('2.3');
  },
  // TODO(2.4)
  addObservation: () => {
    throw new NotImplementedError('2.4');
  },
  /* v8 ignore stop */
});
