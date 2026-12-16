/** Rules about the access of users, without React. */
import { canAccessOwner } from '@/auth/permissions';
import type { OwnerRef, Permission, User } from '@/domain/types';

/** What the access form changes. */
export type UserAccess = Pick<User, 'permissions' | 'scope'>;

const NEED_ALL_CLIENTS: readonly Permission[] = ['clients.manage', 'users.manage'];

/** The users who have this client in their own list. Access to all clients does not count. */
export function assignedUsers(users: readonly User[], owner: OwnerRef): User[] {
  return users.filter((user) => user.scope !== 'all' && canAccessOwner(user, owner));
}

/** A limited user could create a client and then not see it, so managing needs all clients. */
export function needsAllClients({ permissions, scope }: UserAccess): boolean {
  return scope !== 'all' && permissions.some((permission) => NEED_ALL_CLIENTS.includes(permission));
}
