import { NotImplementedError } from '@/lib/errors';
import type { RecordsSlice, SliceCreator } from '../types';

// Each action starts with requireParcelAccess(get(), parcelId, 'parcels.editRecords').
/* v8 ignore start -- stub: remove this pair with the story that implements the file. */
export const createRecordsSlice: SliceCreator<RecordsSlice> = () => ({
  // TODO(2.2): keep at most one crop of each kind per parcel and season.
  saveCrop: () => {
    throw new NotImplementedError('2.2');
  },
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
});
/* v8 ignore stop */
