/**
 * The only way features read state. Every hook returns data the current user may see (AD-2).
 * Add a hook here in a coordinated story; do not export the raw store.
 */
import { useEffect, useMemo } from 'react';
import { hasPermission } from '@/auth/permissions';
import { generateSeed } from '@/data/generateSeed';
import type { Parcel, Permission, PhysicalBlock, User } from '@/domain/types';
import { today } from '@/lib/dates';
import { createAppStore } from './createAppStore';
import { currentUser } from './guards';
import { summarizeParcel, type ParcelSummary } from './parcelSummary';
import { filterParcels, scopeData, type ScopedData } from './scope';
import type { AppState, ParcelFormId } from './types';

const useAppStore = createAppStore(generateSeed({ referenceDate: today() }), () => localStorage);

/** UI state and guarded actions, without the raw tables. */
export type PublicState = Omit<AppState, 'data'>;

/** Selects UI state or an action: `useUi((state) => state.selectParcel)`. */
export function useUi<T>(selector: (state: PublicState) => T): T {
  return useAppStore(selector);
}

/**
 * Reports whether a parcel form has unsaved input, so that the application asks before it is lost.
 * The report ends when the form unmounts.
 */
export function useUnsavedForm(form: ParcelFormId, unsaved: boolean): void {
  const setFormUnsaved = useAppStore((state) => state.setFormUnsaved);
  useEffect(() => {
    setFormUnsaved(form, unsaved);
    return () => {
      setFormUnsaved(form, false);
    };
  }, [form, unsaved, setFormUnsaved]);
}

export function useCurrentUser(): User {
  return useAppStore(currentUser);
}

/** Demo accounts for the user menu. */
export function useDemoUsers(): User[] {
  return useAppStore((state) => state.data.users);
}

export function usePermission(permission: Permission): boolean {
  return hasPermission(useCurrentUser(), permission);
}

/** Client tables limited to the current user's clients. Ignores the client filter. */
export function useScopedData(): ScopedData {
  const data = useAppStore((state) => state.data);
  const user = useCurrentUser();
  return useMemo(() => scopeData(data, user), [data, user]);
}

/** The scoped parcels under the node selected in the client tree, or all of them without a filter. */
export function useFilteredParcels(): Parcel[] {
  const scoped = useScopedData();
  const filter = useAppStore((state) => state.clientFilter);
  return useMemo(() => filterParcels(scoped, filter), [scoped, filter]);
}

/** One summary per scoped parcel. Ignores the client filter, like `useScopedData`. */
export function useParcelSummaries(): ParcelSummary[] {
  const scoped = useScopedData();
  const day = today();
  return useMemo(
    () => scoped.parcels.map((parcel) => summarizeParcel(parcel, scoped, day)),
    [scoped, day],
  );
}

/** Physical blocks are public reference data, so every role sees all of them. */
export function usePhysicalBlocks(): PhysicalBlock[] {
  return useAppStore((state) => state.data.physicalBlocks);
}
