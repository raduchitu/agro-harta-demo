/**
 * The only way features read state. Every hook returns data the current user may see (AD-2).
 * Add a hook here in a coordinated story; do not export the raw store.
 */
import { useMemo } from 'react';
import { hasPermission } from '@/auth/permissions';
import { generateSeed } from '@/data/generateSeed';
import type { Permission, PhysicalBlock, User } from '@/domain/types';
import { today } from '@/lib/dates';
import { createAppStore } from './createAppStore';
import { currentUser } from './guards';
import { scopeData, type ScopedData } from './scope';
import type { AppState } from './types';

const useAppStore = createAppStore(generateSeed({ referenceDate: today() }), () => localStorage);

/** UI state and guarded actions, without the raw tables. */
export type PublicState = Omit<AppState, 'data'>;

/** Selects UI state or an action: `useUi((state) => state.selectParcel)`. */
export function useUi<T>(selector: (state: PublicState) => T): T {
  return useAppStore(selector);
}

export function useCurrentUser(): User {
  return useAppStore(currentUser);
}

/** Demo accounts for the role switcher. */
export function useDemoUsers(): User[] {
  return useAppStore((state) => state.data.users);
}

export function usePermission(permission: Permission): boolean {
  return hasPermission(useCurrentUser(), permission);
}

/** Client tables limited to the current user's clients. */
export function useScopedData(): ScopedData {
  const data = useAppStore((state) => state.data);
  const user = useCurrentUser();
  return useMemo(() => scopeData(data, user), [data, user]);
}

/** Physical blocks are public reference data, so every role sees all of them. */
export function usePhysicalBlocks(): PhysicalBlock[] {
  return useAppStore((state) => state.data.physicalBlocks);
}
