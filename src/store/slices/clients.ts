import { NotImplementedError } from '@/lib/errors';
import type { ClientsSlice, SliceCreator } from '../types';

// Client actions start with requirePermission(get(), 'clients.manage').
/* v8 ignore start -- stub: remove this pair with the story that implements the file. */
export const createClientsSlice: SliceCreator<ClientsSlice> = () => ({
  // TODO(4.1)
  saveHolding: () => {
    throw new NotImplementedError('4.1');
  },
  // TODO(4.1)
  saveCompany: () => {
    throw new NotImplementedError('4.1');
  },
  // TODO(4.1)
  saveFarmer: () => {
    throw new NotImplementedError('4.1');
  },
  // TODO(4.2): RO codes are unique.
  addRoIdentifier: () => {
    throw new NotImplementedError('4.2');
  },
  // TODO(4.2): requires 'users.manage'.
  updateUserAccess: () => {
    throw new NotImplementedError('4.2');
  },
});
/* v8 ignore stop */
