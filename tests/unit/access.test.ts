import { afterEach, describe, expect, it, vi } from 'vitest';
import { AccessDeniedError } from '@/auth/permissions';
import { generateSeed } from '@/data/generateSeed';
import { createAppStore, STORAGE_KEY, STORE_VERSION } from '@/store/createAppStore';
import { currentUser, requireParcelAccess, requirePermission } from '@/store/guards';
import { filterParcels, scopeData } from '@/store/scope';
import type { ClientFilter } from '@/store/types';

const data = generateSeed({ referenceDate: '2026-06-01' });

function memoryStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}

function storeFor(userId: string) {
  const storage = memoryStorage();
  const store = createAppStore(data, () => storage);
  store.getState().switchUser(userId);
  return store;
}

function scopedFor(userId: string) {
  const state = storeFor(userId).getState();
  return scopeData(state.data, currentUser(state));
}

const roIdsOf = (ownerId: string) =>
  data.roIdentifiers.filter(({ owner }) => owner.id === ownerId).map(({ id }) => id);
const parcelOf = (ownerId: string) => {
  const parcel = data.parcels.find(({ roIdentifierId }) =>
    roIdsOf(ownerId).includes(roIdentifierId),
  );
  if (!parcel) throw new Error(`No parcel for ${ownerId}`);
  return parcel;
};

describe('scoped reads', () => {
  it('give an administrator every parcel and client', () => {
    const scoped = scopedFor('user-admin');
    expect(scoped.parcels).toHaveLength(data.parcels.length);
    expect(scoped.holdings).toHaveLength(data.holdings.length);
  });

  it.each([
    ['user-company', 'company-01'],
    ['user-farmer', 'farmer-01'],
  ])('give %s only the parcels of %s', (userId, ownerId) => {
    const { parcels } = scopedFor(userId);
    const expected = data.parcels.filter(({ roIdentifierId }) =>
      roIdsOf(ownerId).includes(roIdentifierId),
    );
    expect(parcels.length).toBeGreaterThan(0);
    expect(parcels).toEqual(expected);
  });

  it('hide the records and clients of other owners from a farmer', () => {
    const scoped = scopedFor('user-farmer');
    const ownParcels = new Set(scoped.parcels.map(({ id }) => id));
    const records = [
      ...scoped.crops,
      ...scoped.treatments,
      ...scoped.observations,
      ...scoped.policies,
    ];
    expect(records.every(({ parcelId }) => ownParcels.has(parcelId))).toBe(true);
    expect(scoped.companies).toEqual([]);
    expect(scoped.holdings).toEqual([]);
    expect(scoped.farmers.map(({ id }) => id)).toEqual(['farmer-01']);
    expect(scoped.imports.every(({ roIdentifierId }) => roIdentifierId === 'ro-06')).toBe(true);
  });

  it('show a company user the parent holding but not its other companies', () => {
    const scoped = scopedFor('user-company');
    expect(scoped.holdings.map(({ id }) => id)).toEqual(['holding-01']);
    expect(scoped.companies.map(({ id }) => id)).toEqual(['company-01']);
  });
});

describe('client filter', () => {
  it.each<[ClientFilter, string[]]>([
    [{ kind: 'holding', id: 'holding-01' }, ['ro-01', 'ro-02', 'ro-03']],
    [{ kind: 'company', id: 'company-01' }, ['ro-01', 'ro-02']],
    [{ kind: 'farmer', id: 'farmer-02' }, ['ro-07']],
    [{ kind: 'roIdentifier', id: 'ro-02' }, ['ro-02']],
  ])('keeps every parcel under %o and no other', (filter, roIds) => {
    const expected = data.parcels.filter(({ roIdentifierId }) => roIds.includes(roIdentifierId));
    const filtered = filterParcels(scopedFor('user-admin'), filter);
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered).toEqual(expected);
  });

  it('keeps every parcel in the scope when there is no filter', () => {
    const scoped = scopedFor('user-farmer');
    expect(filterParcels(scoped, null)).toEqual(scoped.parcels);
  });

  it.each<ClientFilter>([
    { kind: 'holding', id: 'holding-01' },
    { kind: 'company', id: 'company-01' },
    { kind: 'farmer', id: 'farmer-02' },
    { kind: 'roIdentifier', id: 'ro-01' },
  ])('gives a farmer no parcels for %o, which is outside the scope', (filter) => {
    expect(filterParcels(scopedFor('user-farmer'), filter)).toEqual([]);
  });

  it('gives a company user only the own parcels under the parent holding', () => {
    const scoped = scopedFor('user-company');
    const filtered = filterParcels(scoped, { kind: 'holding', id: 'holding-01' });
    expect(filtered).toEqual(scoped.parcels);
  });
});

describe('write guards', () => {
  it('let a farmer edit an owned parcel', () => {
    const state = storeFor('user-farmer').getState();
    const own = parcelOf('farmer-01');
    expect(requireParcelAccess(state, own.id, 'parcels.editBoundary')).toEqual(own);
  });

  it.each([
    ['a parcel of another client', parcelOf('company-01').id],
    ['an unknown parcel', 'parcel-999'],
  ])('refuse a farmer %s', (_case, parcelId) => {
    const state = storeFor('user-farmer').getState();
    expect(() => requireParcelAccess(state, parcelId, 'parcels.editBoundary')).toThrow(
      AccessDeniedError,
    );
  });

  it('refuse a permission the role does not have, even on an owned parcel', () => {
    const state = storeFor('user-farmer').getState();
    expect(() => requireParcelAccess(state, parcelOf('farmer-01').id, 'insurance.edit')).toThrow(
      AccessDeniedError,
    );
    expect(() => requirePermission(state, 'clients.manage')).toThrow(AccessDeniedError);
  });

  it('refuse everything when the current user does not exist', () => {
    const state = { ...storeFor('user-admin').getState(), currentUserId: 'nobody' };
    expect(() => requirePermission(state, 'shp.import')).toThrow(AccessDeniedError);
  });
});

describe('session', () => {
  it('clears selections when the account changes', () => {
    const store = storeFor('user-admin');
    // Set directly: the actions never select a parcel and a block together.
    store.setState({ selectedParcelId: parcelOf('company-01').id, selectedBlockId: 'IL-0001' });
    store.getState().setClientFilter({ kind: 'company', id: 'company-01' });
    store.getState().switchUser('user-farmer');
    expect(store.getState()).toMatchObject({
      currentUserId: 'user-farmer',
      selectedParcelId: null,
      selectedBlockId: null,
      clientFilter: null,
    });
  });

  it('ignores an unknown account', () => {
    const store = storeFor('user-farmer');
    store.getState().switchUser('nobody');
    expect(store.getState().currentUserId).toBe('user-farmer');
  });

  it('changes one layer without touching the others', () => {
    const store = storeFor('user-admin');
    store.getState().setLayerVisible('physicalBlocks', false);
    expect(store.getState().visibleLayers).toEqual({
      physicalBlocks: false,
      parcels: true,
      insurance: false,
    });
  });
});

describe('demo data reset', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('replaces every table with a seed for today and persists it', () => {
    vi.useFakeTimers({ now: new Date(2027, 2, 15, 12) });
    const storage = memoryStorage();
    const emptyTables = Object.fromEntries(Object.keys(data).map((table) => [table, []]));
    // The same ids, so that the current account still exists.
    const users = data.users.map((user) => ({ ...user, permissions: [], scope: [] }));
    const changed = { ...data, ...emptyTables, users };
    const store = createAppStore(changed, () => storage);

    store.getState().resetDemoData();

    const expected = generateSeed({ referenceDate: '2027-03-15' });
    expect(store.getState().data).toEqual(expected);
    expect(createAppStore(changed, () => storage).getState().data).toEqual(expected);
  });

  it('keeps the account and the layers, and clears the selections', () => {
    // The farmer has the fewest permissions: every demo account may reset.
    const store = storeFor('user-farmer');
    store.getState().setLayerVisible('insurance', true);
    // Set directly: the actions never select a parcel and a block together.
    store.setState({ selectedParcelId: parcelOf('farmer-01').id, selectedBlockId: 'IL-0001' });
    store.getState().setClientFilter({ kind: 'farmer', id: 'farmer-01' });

    store.getState().resetDemoData();

    expect(store.getState()).toMatchObject({
      currentUserId: 'user-farmer',
      visibleLayers: { physicalBlocks: true, parcels: true, insurance: true },
      selectedParcelId: null,
      selectedBlockId: null,
      clientFilter: null,
    });
  });
});

describe('persistence', () => {
  const stored = (version: number) =>
    memoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        state: { data: { ...data, parcels: [] }, currentUserId: 'user-farmer' },
        version,
      }),
    });

  it('restores the state of the same version', () => {
    const state = createAppStore(data, () => stored(STORE_VERSION)).getState();
    expect(state.currentUserId).toBe('user-farmer');
    expect(state.data.parcels).toEqual([]);
  });

  it.each([1, 2, 3])('starts from the seed when the stored data has version %i', (version) => {
    const state = createAppStore(data, () => stored(version)).getState();
    expect(state.currentUserId).toBe('user-admin');
    expect(state.data.parcels).toHaveLength(data.parcels.length);
  });
});
