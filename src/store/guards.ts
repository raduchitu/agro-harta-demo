/** Checks for writing actions. Call one before any change (AD-2). */
import { AccessDeniedError, canAccessOwner, hasPermission } from '@/auth/permissions';
import type { Parcel, Permission, User } from '@/domain/types';
import type { AppState } from './types';

export function currentUser(state: AppState): User {
  const user = state.data.users.find(({ id }) => id === state.currentUserId);
  if (!user) throw new AccessDeniedError('no current user');
  return user;
}

export function requirePermission(state: AppState, permission: Permission): User {
  const user = currentUser(state);
  if (!hasPermission(user, permission)) throw new AccessDeniedError(permission);
  return user;
}

/** An unknown parcel and a foreign parcel give the same error, so ids cannot be probed. */
export function requireParcelAccess(
  state: AppState,
  parcelId: string,
  permission: Permission,
): Parcel {
  const user = requirePermission(state, permission);
  const parcel = state.data.parcels.find(({ id }) => id === parcelId);
  const ro = state.data.roIdentifiers.find(({ id }) => id === parcel?.roIdentifierId);
  if (!parcel || !ro || !canAccessOwner(user, ro.owner)) throw new AccessDeniedError(permission);
  return parcel;
}
