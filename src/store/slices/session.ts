import { NotImplementedError } from '@/lib/errors';
import type { SessionSlice, SliceCreator } from '../types';

export const DEFAULT_USER_ID = 'user-admin';

export const createSessionSlice: SliceCreator<SessionSlice> = (set) => ({
  currentUserId: DEFAULT_USER_ID,

  switchUser: (userId) => {
    set((state) =>
      state.data.users.some(({ id }) => id === userId)
        ? {
            currentUserId: userId,
            // Selections may point at data the next user must not see.
            selectedParcelId: null,
            selectedBlockId: null,
            clientFilter: null,
          }
        : state,
    );
  },

  /* v8 ignore start -- stub */
  // TODO(1.1): generate the seed again, clear selections, confirm in the user menu.
  resetDemoData: () => {
    throw new NotImplementedError('1.1');
  },
  /* v8 ignore stop */
});
