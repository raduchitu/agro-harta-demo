import type { OwnerRef, Permission, Role, User } from '@/domain/types';

/** Spec section 2. An administrator may change the list per user. */
export const DEFAULT_PERMISSIONS: Record<Role, Permission[]> = {
  admin: [
    'clients.manage',
    'users.manage',
    'shp.import',
    'parcels.editBoundary',
    'parcels.editRecords',
    'insurance.edit',
  ],
  companyUser: ['shp.import', 'parcels.editBoundary', 'parcels.editRecords'],
  farmer: ['parcels.editBoundary', 'parcels.editRecords'],
};

export class AccessDeniedError extends Error {
  constructor(action: string) {
    super(`Access denied: ${action}`);
    this.name = 'AccessDeniedError';
  }
}

export function hasPermission(user: User, permission: Permission): boolean {
  return user.permissions.includes(permission);
}

export function canAccessOwner(user: User, owner: OwnerRef): boolean {
  if (user.scope === 'all') return true;
  return user.scope.some((ref) => ref.kind === owner.kind && ref.id === owner.id);
}
