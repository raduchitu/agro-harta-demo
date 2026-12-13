import { NotImplementedError } from '@/lib/errors';
import type { InsuranceSlice, SliceCreator } from '../types';

// Each action starts with requireParcelAccess(get(), parcelId, 'insurance.edit').
/* v8 ignore start -- stub: remove this pair with the story that implements the file. */
export const createInsuranceSlice: SliceCreator<InsuranceSlice> = () => ({
  // TODO(2.6): keep at most one policy per parcel.
  savePolicy: () => {
    throw new NotImplementedError('2.6');
  },
  // TODO(2.6)
  deletePolicy: () => {
    throw new NotImplementedError('2.6');
  },
});
/* v8 ignore stop */
