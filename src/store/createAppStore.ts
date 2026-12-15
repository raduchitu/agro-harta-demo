import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { DemoData } from '@/domain/types';
import { createClientsSlice } from './slices/clients';
import { createGeometrySlice } from './slices/geometry';
import { createImportsSlice } from './slices/imports';
import { createInsuranceSlice } from './slices/insurance';
import { createRecordsSlice } from './slices/records';
import { createSessionSlice } from './slices/session';
import { createUiSlice } from './slices/ui';
import type { AppState } from './types';

export const STORAGE_KEY = 'agro-harta-demo';
/** Raise it when a persisted type changes: older browser data is then replaced (AD-10). */
export const STORE_VERSION = 2;

export function createAppStore(data: DemoData, storage: () => StateStorage) {
  return create<AppState>()(
    persist(
      (...args) => ({
        data,
        ...createSessionSlice(...args),
        ...createUiSlice(...args),
        ...createRecordsSlice(...args),
        ...createInsuranceSlice(...args),
        ...createGeometrySlice(...args),
        ...createClientsSlice(...args),
        ...createImportsSlice(...args),
      }),
      {
        name: STORAGE_KEY,
        version: STORE_VERSION,
        storage: createJSONStorage(storage),
        partialize: ({ data: tables, currentUserId }) => ({ data: tables, currentUserId }),
        // Another version: keep the new seed and drop the stored state.
        migrate: () => ({}),
      },
    ),
  );
}
