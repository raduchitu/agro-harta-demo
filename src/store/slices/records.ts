import { AccessDeniedError } from '@/auth/permissions';
import type { Crop, Observation, Treatment } from '@/domain/types';
import { today } from '@/lib/dates';
import { newId } from '@/lib/ids';
import { requireParcelAccess } from '../guards';
import type { RecordsSlice, SliceCreator } from '../types';

// Each action calls requireParcelAccess(get(), parcelId, 'parcels.editRecords') before any change.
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
  saveTreatment: (draft) => {
    const state = get();
    requireParcelAccess(state, draft.parcelId, 'parcels.editRecords');
    const { treatments } = state.data;
    if (
      draft.id !== undefined &&
      !treatments.some(({ id, parcelId }) => id === draft.id && parcelId === draft.parcelId)
    ) {
      throw new AccessDeniedError('treatment of another parcel');
    }
    const saved: Treatment = { ...draft, id: draft.id ?? newId('treatment') };
    // The order of the table is the order of adding, and the list needs it for treatments of one
    // day. So an edit keeps the place of the record.
    set({
      data: {
        ...state.data,
        treatments:
          draft.id === undefined
            ? [...treatments, saved]
            : treatments.map((treatment) => (treatment.id === saved.id ? saved : treatment)),
      },
    });
  },
  deleteTreatment: (treatmentId) => {
    const state = get();
    const { treatments } = state.data;
    const deleted = treatments.find(({ id }) => id === treatmentId);
    // An unknown id and a foreign treatment give the same error, so ids cannot be probed.
    if (!deleted) throw new AccessDeniedError('parcels.editRecords');
    requireParcelAccess(state, deleted.parcelId, 'parcels.editRecords');
    set({
      data: { ...state.data, treatments: treatments.filter(({ id }) => id !== treatmentId) },
    });
  },
  addObservation: ({ parcelId, text, labels }) => {
    const state = get();
    requireParcelAccess(state, parcelId, 'parcels.editRecords');
    const added: Observation = {
      id: newId('observation'),
      parcelId,
      text,
      recordedOn: today(),
      authorUserId: state.currentUserId,
      labels,
    };
    // At the end, because the list needs the order of adding for observations of one day.
    set({ data: { ...state.data, observations: [...state.data.observations, added] } });
  },
});
