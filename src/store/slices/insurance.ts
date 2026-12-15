import { AccessDeniedError } from '@/auth/permissions';
import type { InsurancePolicy } from '@/domain/types';
import { newId } from '@/lib/ids';
import { requireParcelAccess } from '../guards';
import type { InsuranceSlice, SliceCreator } from '../types';

// Each action calls requireParcelAccess(get(), parcelId, 'insurance.edit') before any change.
export const createInsuranceSlice: SliceCreator<InsuranceSlice> = (set, get) => ({
  savePolicy: (draft) => {
    const state = get();
    requireParcelAccess(state, draft.parcelId, 'insurance.edit');
    const { policies } = state.data;
    // Not the id but the parcel decides what is replaced: a parcel has at most one policy.
    const replaced = policies.find(({ parcelId }) => parcelId === draft.parcelId);
    // An unknown id and the id of another parcel give the same error, so ids cannot be probed.
    if (draft.id !== undefined && draft.id !== replaced?.id) {
      throw new AccessDeniedError('policy of another parcel');
    }
    const saved: InsurancePolicy = { ...draft, id: replaced?.id ?? newId('policy') };
    set({
      data: { ...state.data, policies: [...policies.filter((p) => p !== replaced), saved] },
    });
  },
  deletePolicy: (policyId) => {
    const state = get();
    const { policies } = state.data;
    const deleted = policies.find(({ id }) => id === policyId);
    // An unknown id and a foreign policy give the same error, so ids cannot be probed.
    if (!deleted) throw new AccessDeniedError('insurance.edit');
    requireParcelAccess(state, deleted.parcelId, 'insurance.edit');
    set({ data: { ...state.data, policies: policies.filter(({ id }) => id !== policyId) } });
  },
});
