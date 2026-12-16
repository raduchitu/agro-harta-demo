import { beforeEach, describe, expect, it } from 'vitest';
import { AccessDeniedError, DEFAULT_PERMISSIONS } from '@/auth/permissions';
import { generateSeed } from '@/data/generateSeed';
import type { DemoData, OwnerRef, Permission, User } from '@/domain/types';
import { assignedUsers, needsAllClients } from '@/features/clients/userAccess';
import { RefusedError } from '@/lib/errors';
import { createAppStore } from '@/store/createAppStore';
import { currentUser } from '@/store/guards';
import { filterParcels, scopeData } from '@/store/scope';
import type { ClientFilter } from '@/store/types';

const data = generateSeed({ referenceDate: '2026-06-01' });

// In the demo data, holding-01 has company-01 and company-02, and holding-02 has company-03.
const AGRO_FARM: OwnerRef = { kind: 'company', id: 'company-01' };
const GREEN_FIELDS: OwnerRef = { kind: 'company', id: 'company-02' };
const TERRA: OwnerRef = { kind: 'company', id: 'company-03' };
const FARMER: OwnerRef = { kind: 'farmer', id: 'farmer-02' };

const { admin: ADMIN_PERMISSIONS, companyUser: COMPANY_PERMISSIONS } = DEFAULT_PERMISSIONS;
const without = (...removed: Permission[]) =>
  ADMIN_PERMISSIONS.filter((permission) => !removed.includes(permission));

let stored = '';
const storage = () => ({
  getItem: () => stored || null,
  setItem: (_key: string, text: string) => {
    stored = text;
  },
  removeItem: () => {},
});

let store: ReturnType<typeof createAppStore>;
const state = () => store.getState();
const scoped = () => scopeData(state().data, currentUser(state()));

const withAccess = (
  tables: DemoData,
  userId: string,
  access: Pick<User, 'permissions' | 'scope'>,
): DemoData => ({
  ...tables,
  users: tables.users.map((user) => (user.id === userId ? { ...user, ...access } : user)),
});

/** The first parcel of this client or RO identifier. */
function parcelOf(client: ClientFilter): string {
  const parcel = filterParcels(scopeData(data, currentUser(state())), client)[0];
  if (!parcel) throw new Error(`No parcel for ${client.id}`);
  return parcel.id;
}

/** Then the administrator is no longer the only one, and can lose the own manage permissions. */
function addSecondAdministrator() {
  state().updateUserAccess('user-company', {
    permissions: [...COMPANY_PERMISSIONS, 'users.manage'],
    scope: 'all',
  });
}

function select(clientFilter: ClientFilter | null, parcelId: string) {
  state().setClientFilter(clientFilter);
  state().selectParcel(parcelId);
}

beforeEach(() => {
  stored = '';
  store = createAppStore(data, storage);
});

describe('changing the access of another user', () => {
  it('changes only that user, and applies after a switch and a reload', () => {
    const access = { permissions: COMPANY_PERMISSIONS, scope: [AGRO_FARM, TERRA] };
    state().updateUserAccess('user-company', access);
    expect(state().data).toEqual(withAccess(data, 'user-company', access));
    expect(scoped().parcels).toHaveLength(data.parcels.length);

    state().switchUser('user-company');
    store = createAppStore(data, storage);
    expect(scoped().companies.map(({ id }) => id)).toEqual([AGRO_FARM.id, TERRA.id]);
    expect(scoped().holdings.map(({ id }) => id)).toEqual(['holding-01', 'holding-02']);
    expect(scoped().parcels).toHaveLength(17);
  });

  it('keeps the filter and the selected parcel of the administrator', () => {
    const parcelId = parcelOf(TERRA);
    select(TERRA, parcelId);
    state().updateUserAccess('user-company', { permissions: COMPANY_PERMISSIONS, scope: [FARMER] });
    expect(state().clientFilter).toEqual(TERRA);
    expect(state().selectedParcelId).toBe(parcelId);
  });

  it('can leave the user without any client', () => {
    state().updateUserAccess('user-company', { permissions: COMPANY_PERMISSIONS, scope: [] });
    state().switchUser('user-company');
    expect(Object.values(scoped()).flat()).toEqual([]);
  });
});

describe('changing the own access', () => {
  it('applies to the next action, without a switch', () => {
    const policyId = data.policies[0]?.id ?? '';
    state().updateUserAccess('user-admin', {
      permissions: without('insurance.edit'),
      scope: 'all',
    });
    expect(() => {
      state().deletePolicy(policyId);
    }).toThrow(AccessDeniedError);
    expect(state().data.policies).toEqual(data.policies);
  });

  const limitToAgroFarm = () => {
    addSecondAdministrator();
    state().updateUserAccess('user-admin', {
      permissions: without('clients.manage', 'users.manage'),
      scope: [AGRO_FARM],
    });
  };

  it.each<[ClientFilter, OwnerRef]>([
    [TERRA, TERRA],
    [{ kind: 'holding', id: 'holding-02' }, TERRA],
    [{ kind: 'roIdentifier', id: 'ro-04' }, TERRA],
    [FARMER, FARMER],
  ])('clears the filter %o and the parcel, which are now hidden', (filter, owner) => {
    select(filter, parcelOf(owner));
    limitToAgroFarm();
    expect(state().clientFilter).toBeNull();
    expect(state().selectedParcelId).toBeNull();
    expect(scoped().parcels).toHaveLength(10);
  });

  it('clears a hidden parcel that was selected without a filter', () => {
    select(null, parcelOf(TERRA));
    limitToAgroFarm();
    expect(state().selectedParcelId).toBeNull();
  });

  it.each<ClientFilter>([AGRO_FARM, { kind: 'roIdentifier', id: 'ro-01' }])(
    'keeps the filter %o and the parcel, which are still visible',
    (filter) => {
      const parcelId = parcelOf(filter);
      select(filter, parcelId);
      limitToAgroFarm();
      expect(state().clientFilter).toEqual(filter);
      expect(state().selectedParcelId).toBe(parcelId);
    },
  );

  it('clears only the parcel when the filtered holding is still visible', () => {
    const holding: ClientFilter = { kind: 'holding', id: 'holding-01' };
    select(holding, parcelOf(GREEN_FIELDS));
    limitToAgroFarm();
    expect(state().clientFilter).toEqual(holding);
    expect(state().selectedParcelId).toBeNull();
  });
});

describe('a refused change of access', () => {
  it.each(['user-company', 'user-farmer'])('changes nothing for %s', (userId) => {
    state().switchUser(userId);
    for (const changed of ['user-admin', userId]) {
      expect(() => {
        state().updateUserAccess(changed, { permissions: ADMIN_PERMISSIONS, scope: 'all' });
      }).toThrow(AccessDeniedError);
    }
    expect(state().data).toBe(data);
  });

  it('changes nothing for an unknown user', () => {
    expect(() => {
      state().updateUserAccess('user-99', { permissions: ADMIN_PERMISSIONS, scope: 'all' });
    }).toThrow(AccessDeniedError);
    expect(state().data).toBe(data);
  });

  it.each<[string, Pick<User, 'permissions' | 'scope'>]>([
    ['users.manage', { permissions: without('users.manage'), scope: 'all' }],
    [
      'both manage permissions and the other clients',
      { permissions: without('clients.manage', 'users.manage'), scope: [AGRO_FARM] },
    ],
  ])('keeps the last administrator, who would lose %s', (_case, access) => {
    const change = () => {
      state().updateUserAccess('user-admin', access);
    };
    expect(change).toThrow(RefusedError);
    expect(change).toThrow(
      expect.objectContaining({ reason: 'lastAdministrator' }) as RefusedError,
    );
    expect(state().data).toBe(data);

    addSecondAdministrator();
    change();
    expect(currentUser(state())).toMatchObject(access);
  });
});

describe('an access that needs all clients', () => {
  it.each<[Permission[], User['scope'], boolean]>([
    [[...COMPANY_PERMISSIONS, 'clients.manage'], [AGRO_FARM], true],
    [['users.manage'], [AGRO_FARM], true],
    [ADMIN_PERMISSIONS, [AGRO_FARM], true],
    [['clients.manage'], [], true],
    [[...COMPANY_PERMISSIONS, 'clients.manage'], 'all', false],
    [ADMIN_PERMISSIONS, 'all', false],
    [without('clients.manage', 'users.manage'), [AGRO_FARM], false],
    [[], [], false],
  ])('%j with the clients %j: %s', (permissions, scope, expected) => {
    expect(needsAllClients({ permissions, scope })).toBe(expected);
  });
});

describe('the users assigned to a client', () => {
  const names = (owner: OwnerRef, tables = data) =>
    assignedUsers(tables.users, owner).map(({ id }) => id);

  it('are those with this client, without the users who see all clients', () => {
    expect(names(AGRO_FARM)).toEqual(['user-company']);
    expect(names({ kind: 'farmer', id: 'farmer-01' })).toEqual(['user-farmer']);
    expect(names(TERRA)).toEqual([]);
  });

  it('can be several, and follow a change of access', () => {
    const changed = withAccess(data, 'user-farmer', { permissions: [], scope: [TERRA, AGRO_FARM] });
    expect(names(AGRO_FARM, changed)).toEqual(['user-company', 'user-farmer']);
    expect(names({ kind: 'farmer', id: 'farmer-01' }, changed)).toEqual([]);
  });
});
