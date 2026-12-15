import { generateSeed } from '@/data/generateSeed';
import { today } from '@/lib/dates';
import type { SessionSlice, SliceCreator } from '../types';
import { NO_PARCEL_FILTERS } from './ui';

export const DEFAULT_USER_ID = 'user-admin';

/** They may point at data the next user must not see, or at records that a reset replaced. */
const CLEARED_SELECTIONS = {
  selectedParcelId: null,
  selectedBlockId: null,
  clientFilter: null,
  parcelFilters: NO_PARCEL_FILTERS,
  unsavedForms: [],
  waitingAction: null,
};

export const createSessionSlice: SliceCreator<SessionSlice> = (set) => ({
  currentUserId: DEFAULT_USER_ID,

  switchUser: (userId) => {
    set((state) =>
      state.data.users.some(({ id }) => id === userId)
        ? { currentUserId: userId, ...CLEARED_SELECTIONS }
        : state,
    );
  },

  // No permission check: the reset is a demo tool for every account (AD-2, exception).
  resetDemoData: () => {
    set({ data: generateSeed({ referenceDate: today() }), ...CLEARED_SELECTIONS });
  },
});
