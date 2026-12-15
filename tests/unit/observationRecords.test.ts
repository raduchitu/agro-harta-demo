import { beforeEach, describe, expect, it } from 'vitest';
import { AccessDeniedError } from '@/auth/permissions';
import { generateSeed } from '@/data/generateSeed';
import type { DemoData } from '@/domain/types';
import { today } from '@/lib/dates';
import { createAppStore } from '@/store/createAppStore';
import type { AppState } from '@/store/types';

type NewObservation = Parameters<AppState['addObservation']>[0];

const data = generateSeed({ referenceDate: '2026-06-01' });

// Parcel 017 belongs to company-01, parcel 019 to farmer-01.
const FOREIGN_PARCEL_ID = 'parcel-017';
const PARCEL_ID = 'parcel-019';

const note = (values: Partial<NewObservation> = {}): NewObservation => ({
  parcelId: PARCEL_ID,
  text: 'Observație test',
  labels: ['teren', 'secetă'],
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

const addObservation = (observation: NewObservation) => {
  store.getState().addObservation(observation);
};
const observations = () => store.getState().data.observations;

beforeEach(() => {
  openStore();
});

describe('adding an observation', () => {
  it('stores the text and labels with the current user as author and today as date', () => {
    addObservation(note());
    expect(observations().at(-1)).toEqual({
      ...note(),
      id: expect.stringMatching(/^observation-/) as string,
      authorUserId: 'user-farmer',
      recordedOn: today(),
    });
  });

  it('adds each one at the end with its own id, also without labels', () => {
    addObservation(note());
    addObservation(note({ text: 'A doua', labels: [] }));
    expect(observations().slice(0, -2)).toEqual(data.observations);
    expect(observations().slice(-2)).toMatchObject([note(), note({ text: 'A doua', labels: [] })]);
    expect(new Set(observations().map(({ id }) => id)).size).toBe(observations().length);
  });

  it('is kept in the browser', () => {
    addObservation(note());
    expect(createAppStore(data, storage).getState().data.observations).toEqual(observations());
  });
});

describe('a refused observation', () => {
  const withoutPermission: DemoData = {
    ...data,
    users: data.users.map((user) => ({
      ...user,
      permissions: user.permissions.filter((permission) => permission !== 'parcels.editRecords'),
    })),
  };

  it.each<[string, DemoData, string]>([
    ['a foreign parcel', data, FOREIGN_PARCEL_ID],
    ['an unknown parcel', data, 'parcel-999'],
    ['a user without the permission', withoutPermission, PARCEL_ID],
  ])('changes nothing for %s', (_case, tables, parcelId) => {
    openStore(tables);
    const before = structuredClone(store.getState().data);
    expect(() => {
      addObservation(note({ parcelId }));
    }).toThrow(AccessDeniedError);
    expect(store.getState().data).toEqual(before);
  });
});
