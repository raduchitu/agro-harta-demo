import { beforeEach, describe, expect, it } from 'vitest';
import { AccessDeniedError } from '@/auth/permissions';
import { generateSeed } from '@/data/generateSeed';
import type { DemoData, InsurancePolicy } from '@/domain/types';
import { createAppStore } from '@/store/createAppStore';
import type { Draft } from '@/store/types';

const data = generateSeed({ referenceDate: '2026-06-01' });

// In the demo data, parcels 001 and 019 have a policy; 002 and 020 have none. Parcel 019 belongs
// to the farmer, 016 to the company user.
const INSURED_PARCEL_ID = 'parcel-001';
const POLICY_ID = 'policy-parcel-001';
const EMPTY_PARCEL_ID = 'parcel-002';
const FARMER_PARCEL_ID = 'parcel-019';
const FARMER_POLICY_ID = 'policy-parcel-019';

const draft = (values: Partial<Draft<InsurancePolicy>> = {}): Draft<InsurancePolicy> => ({
  parcelId: EMPTY_PARCEL_ID,
  policyNumber: 'TEST-1',
  provider: 'Asigurător test',
  product: 'Produs test',
  insuredAreaHa: 32.71,
  insuredCrop: 'wheat',
  insuredAmountRon: 150000,
  startsOn: '2026-06-01',
  endsOn: '2027-06-01',
  ...values,
});

let stored = '';
const storage = () => ({
  getItem: () => stored || null,
  setItem: (_key: string, text: string) => {
    stored = text;
  },
  removeItem: () => {},
});

let store: ReturnType<typeof createAppStore>;

function openStore(userId = 'user-admin', tables: DemoData = data) {
  stored = '';
  store = createAppStore(tables, storage);
  store.getState().switchUser(userId);
}

const savePolicy = (policy: Draft<InsurancePolicy>) => {
  store.getState().savePolicy(policy);
};
const deletePolicy = (id: string) => {
  store.getState().deletePolicy(id);
};
const policies = () => store.getState().data.policies;
const policiesOf = (id: string) => policies().filter(({ parcelId }) => parcelId === id);
const othersThan = (id: string, all: InsurancePolicy[]) =>
  all.filter(({ parcelId }) => parcelId !== id);

beforeEach(() => {
  openStore();
});

it('uses demo data with the named policies', () => {
  const policyIdOf = (id: string) => data.policies.find(({ parcelId }) => parcelId === id)?.id;
  expect(policyIdOf(INSURED_PARCEL_ID)).toBe(POLICY_ID);
  expect(policyIdOf(FARMER_PARCEL_ID)).toBe(FARMER_POLICY_ID);
  expect(policyIdOf(EMPTY_PARCEL_ID)).toBeUndefined();
});

describe('saving a policy', () => {
  it('adds one with its own id to a parcel without a policy', () => {
    savePolicy(draft());
    expect(policiesOf(EMPTY_PARCEL_ID)).toEqual([{ ...draft(), id: expect.any(String) as string }]);
    expect(othersThan(EMPTY_PARCEL_ID, policies())).toEqual(data.policies);
    expect(new Set(policies().map(({ id }) => id)).size).toBe(policies().length);
  });

  it.each([
    ['with its id', { id: POLICY_ID }],
    ['without an id', {}],
  ])('replaces the policy of an insured parcel, %s', (_case, id) => {
    const changed = draft({ parcelId: INSURED_PARCEL_ID, ...id });
    savePolicy(changed);
    expect(policiesOf(INSURED_PARCEL_ID)).toEqual([{ ...changed, id: POLICY_ID }]);
    expect(othersThan(INSURED_PARCEL_ID, policies())).toEqual(
      othersThan(INSURED_PARCEL_ID, data.policies),
    );
  });

  it('is kept in the browser', () => {
    savePolicy(draft());
    expect(createAppStore(data, storage).getState().data.policies).toEqual(policies());
  });
});

describe('deleting a policy', () => {
  it('removes only that one', () => {
    deletePolicy(POLICY_ID);
    expect(policies()).toEqual(data.policies.filter(({ id }) => id !== POLICY_ID));
    expect(policies()).toHaveLength(data.policies.length - 1);
  });
});

describe('a refused change', () => {
  /** The company user may edit policies, but only of the own parcels. */
  const companyWithPermission: DemoData = {
    ...data,
    users: data.users.map((user) =>
      user.id === 'user-company'
        ? { ...user, permissions: [...user.permissions, 'insurance.edit'] }
        : user,
    ),
  };

  function expectRefused(change: () => void) {
    const before = structuredClone(store.getState().data);
    expect(change).toThrow(AccessDeniedError);
    expect(store.getState().data).toEqual(before);
  }

  it.each<[string, string, Partial<Draft<InsurancePolicy>>]>([
    ['the policy of another parcel', 'user-admin', { id: POLICY_ID }],
    ['an unknown policy', 'user-admin', { id: 'policy-unknown' }],
    ['an unknown parcel', 'user-admin', { parcelId: 'parcel-999' }],
    ['a user without the permission', 'user-farmer', { parcelId: FARMER_PARCEL_ID }],
    ['a foreign parcel', 'user-company', { parcelId: FARMER_PARCEL_ID }],
    [
      'a foreign parcel and its policy',
      'user-company',
      { parcelId: FARMER_PARCEL_ID, id: FARMER_POLICY_ID },
    ],
  ])('saves nothing for %s', (_case, userId, values) => {
    openStore(userId, companyWithPermission);
    expectRefused(() => {
      savePolicy(draft(values));
    });
  });

  it.each([
    ['an unknown policy', 'user-admin', 'policy-unknown'],
    ['a user without the permission', 'user-farmer', FARMER_POLICY_ID],
    ['the policy of a foreign parcel', 'user-company', FARMER_POLICY_ID],
  ])('deletes nothing for %s', (_case, userId, id) => {
    openStore(userId, companyWithPermission);
    expectRefused(() => {
      deletePolicy(id);
    });
  });

  it('leaves the company user the policies of the own parcels', () => {
    openStore('user-company', companyWithPermission);
    savePolicy(draft({ parcelId: 'parcel-016' }));
    expect(policiesOf('parcel-016')).toMatchObject([{ policyNumber: 'TEST-1' }]);
    deletePolicy('policy-parcel-016');
    expect(policiesOf('parcel-016')).toEqual([]);
  });
});
