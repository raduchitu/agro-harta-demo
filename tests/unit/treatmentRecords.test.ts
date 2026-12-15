import { beforeEach, describe, expect, it } from 'vitest';
import { AccessDeniedError } from '@/auth/permissions';
import { generateSeed } from '@/data/generateSeed';
import type { DemoData, Treatment } from '@/domain/types';
import { createAppStore } from '@/store/createAppStore';
import type { Draft } from '@/store/types';

const data = generateSeed({ referenceDate: '2026-06-01' });

// Parcels 016 and 017 belong to company-01, parcels 019 and 020 to farmer-01. In the demo data,
// 017 and 019 have two treatments each; 016 and 020 have none.
const FOREIGN_PARCEL_ID = 'parcel-017';
const PARCEL_ID = 'parcel-019';
const EMPTY_PARCEL_ID = 'parcel-020';
const FOREIGN_TREATMENT_ID = 'treatment-parcel-017-1';
const TREATMENT_ID = 'treatment-parcel-019-1';

const draft = (values: Partial<Draft<Treatment>> = {}): Draft<Treatment> => ({
  parcelId: PARCEL_ID,
  name: 'Fungicid test',
  category: 'fungicide',
  appliedOn: '2026-05-20',
  dosage: '0,8 l/ha',
  notes: 'Notă test',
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

function openStore(tables: DemoData = data) {
  stored = '';
  store = createAppStore(tables, storage);
  store.getState().switchUser('user-farmer');
}

const saveTreatment = (treatment: Draft<Treatment>) => {
  store.getState().saveTreatment(treatment);
};
const deleteTreatment = (id: string) => {
  store.getState().deleteTreatment(id);
};
const treatments = () => store.getState().data.treatments;

beforeEach(() => {
  openStore();
});

it('uses demo data in which the named treatments exist', () => {
  const parcelOf = (id: string) => data.treatments.find((treatment) => treatment.id === id);
  expect(parcelOf(TREATMENT_ID)?.parcelId).toBe(PARCEL_ID);
  expect(parcelOf(FOREIGN_TREATMENT_ID)?.parcelId).toBe(FOREIGN_PARCEL_ID);
});

describe('saving a treatment', () => {
  it('adds a new one with its own id at the end, also on the date of another one', () => {
    saveTreatment(draft());
    saveTreatment(draft({ name: 'Al doilea' }));
    expect(treatments().slice(0, -2)).toEqual(data.treatments);
    expect(treatments().slice(-2)).toMatchObject([draft(), draft({ name: 'Al doilea' })]);
    expect(new Set(treatments().map(({ id }) => id)).size).toBe(treatments().length);
  });

  it('replaces only the edited one, at its place', () => {
    const edited = draft({ id: TREATMENT_ID });
    saveTreatment(edited);
    expect(treatments()).toEqual(
      data.treatments.map((treatment) => (treatment.id === TREATMENT_ID ? edited : treatment)),
    );
  });

  it('is kept in the browser', () => {
    saveTreatment(draft());
    expect(createAppStore(data, storage).getState().data.treatments).toEqual(treatments());
  });
});

describe('deleting a treatment', () => {
  it('removes only that one', () => {
    deleteTreatment(TREATMENT_ID);
    expect(treatments()).toEqual(data.treatments.filter(({ id }) => id !== TREATMENT_ID));
    expect(treatments()).toHaveLength(data.treatments.length - 1);
  });
});

describe('a refused change', () => {
  const withoutPermission: DemoData = {
    ...data,
    users: data.users.map((user) => ({
      ...user,
      permissions: user.permissions.filter((permission) => permission !== 'parcels.editRecords'),
    })),
  };

  function expectRefused(change: () => void) {
    const before = structuredClone(store.getState().data);
    expect(change).toThrow(AccessDeniedError);
    expect(store.getState().data).toEqual(before);
  }

  it.each<[string, DemoData, Partial<Draft<Treatment>>]>([
    ['a foreign parcel', data, { parcelId: FOREIGN_PARCEL_ID }],
    [
      'a foreign parcel and its treatment',
      data,
      { parcelId: FOREIGN_PARCEL_ID, id: FOREIGN_TREATMENT_ID },
    ],
    ['an unknown parcel', data, { parcelId: 'parcel-999' }],
    ['a user without the permission', withoutPermission, {}],
    [
      'a treatment of a foreign parcel',
      data,
      { parcelId: EMPTY_PARCEL_ID, id: FOREIGN_TREATMENT_ID },
    ],
    ['a treatment of another own parcel', data, { parcelId: EMPTY_PARCEL_ID, id: TREATMENT_ID }],
    ['an unknown treatment', data, { id: 'treatment-unknown' }],
  ])('saves nothing for %s', (_case, tables, values) => {
    openStore(tables);
    expectRefused(() => {
      saveTreatment(draft(values));
    });
  });

  it.each<[string, DemoData, string]>([
    ['a foreign treatment', data, FOREIGN_TREATMENT_ID],
    ['an unknown treatment', data, 'treatment-unknown'],
    ['a user without the permission', withoutPermission, TREATMENT_ID],
  ])('deletes nothing for %s', (_case, tables, id) => {
    openStore(tables);
    expectRefused(() => {
      deleteTreatment(id);
    });
  });
});
