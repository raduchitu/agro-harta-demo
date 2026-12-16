import type { Polygon } from 'geojson';
import { beforeEach, describe, expect, it } from 'vitest';
import { AccessDeniedError } from '@/auth/permissions';
import { generateSeed } from '@/data/generateSeed';
import { effectiveGeometry } from '@/domain/parcel';
import type { AreaGeometry, DemoData } from '@/domain/types';
import { createAppStore } from '@/store/createAppStore';

const data = generateSeed({ referenceDate: '2026-06-01' });

// In the demo data, parcel 019 belongs to the farmer, and 001 to a company.
const FOREIGN_PARCEL_ID = 'parcel-001';
const OWN_PARCEL_ID = 'parcel-019';

const EDITED: Polygon = {
  type: 'Polygon',
  coordinates: [
    [
      [26.1, 44.5],
      [26.11, 44.5],
      [26.11, 44.51],
      [26.1, 44.5],
    ],
  ],
};
const EDITED_AGAIN: Polygon = {
  type: 'Polygon',
  coordinates: [
    [
      [26.1, 44.5],
      [26.12, 44.5],
      [26.12, 44.51],
      [26.1, 44.5],
    ],
  ],
};

let stored = '';
const storage = () => ({
  getItem: () => stored || null,
  setItem: (_key: string, text: string) => {
    stored = text;
  },
  removeItem: () => {},
});

let store: ReturnType<typeof createAppStore>;

function openStore(userId: string, tables: DemoData = data) {
  stored = '';
  store = createAppStore(tables, storage);
  store.getState().switchUser(userId);
}

const saveBoundary = (parcelId: string, geometry: AreaGeometry = EDITED) => {
  store.getState().saveBoundary(parcelId, geometry);
};
const resetBoundary = (parcelId: string) => {
  store.getState().resetBoundary(parcelId);
};

function parcelIn(tables: DemoData, parcelId: string) {
  const parcel = tables.parcels.find(({ id }) => id === parcelId);
  if (!parcel) throw new Error(`No parcel ${parcelId}`);
  return parcel;
}
const parcel = (parcelId: string) => parcelIn(store.getState().data, parcelId);
const originals = (tables: DemoData) =>
  JSON.stringify(tables.parcels.map(({ geometryOriginal }) => geometryOriginal));
/** So that a reset of any parcel would change something. */
const withEditedBoundaries = (tables: DemoData): DemoData => ({
  ...tables,
  parcels: tables.parcels.map((parcel) => ({ ...parcel, geometryModified: EDITED })),
});

beforeEach(() => {
  openStore('user-farmer');
});

describe('saving a boundary', () => {
  it('changes only the edited boundary of that parcel', () => {
    saveBoundary(OWN_PARCEL_ID);
    expect(store.getState().data).toEqual({
      ...data,
      parcels: data.parcels.map((before) =>
        before.id === OWN_PARCEL_ID ? { ...before, geometryModified: EDITED } : before,
      ),
    });
    expect(effectiveGeometry(parcel(OWN_PARCEL_ID))).toEqual(EDITED);
  });

  it('keeps every original boundary byte for byte, also after a second save', () => {
    const before = originals(data);
    saveBoundary(OWN_PARCEL_ID);
    expect(originals(store.getState().data)).toBe(before);
    saveBoundary(OWN_PARCEL_ID, EDITED_AGAIN);
    expect(originals(store.getState().data)).toBe(before);
    expect(parcel(OWN_PARCEL_ID).geometryModified).toEqual(EDITED_AGAIN);
  });

  it('is kept in the browser, with the original', () => {
    const before = originals(data);
    saveBoundary(OWN_PARCEL_ID);
    const reloaded = createAppStore(data, storage).getState().data;
    expect(parcelIn(reloaded, OWN_PARCEL_ID).geometryModified).toEqual(EDITED);
    expect(originals(reloaded)).toBe(before);
  });
});

describe('resetting a boundary', () => {
  it('removes only the edited boundary of that parcel', () => {
    const tables = withEditedBoundaries(data);
    openStore('user-farmer', tables);
    resetBoundary(OWN_PARCEL_ID);
    expect(store.getState().data).toEqual({
      ...tables,
      parcels: tables.parcels.map((before) =>
        before.id === OWN_PARCEL_ID ? { ...before, geometryModified: null } : before,
      ),
    });
    expect(effectiveGeometry(parcel(OWN_PARCEL_ID))).toEqual(
      parcelIn(data, OWN_PARCEL_ID).geometryOriginal,
    );
  });

  it('keeps every original boundary byte for byte, also after a reload', () => {
    const before = originals(data);
    saveBoundary(OWN_PARCEL_ID);
    resetBoundary(OWN_PARCEL_ID);
    expect(originals(store.getState().data)).toBe(before);
    const reloaded = createAppStore(data, storage).getState().data;
    expect(parcelIn(reloaded, OWN_PARCEL_ID).geometryModified).toBeNull();
    expect(originals(reloaded)).toBe(before);
  });
});

const withoutPermission: DemoData = {
  ...data,
  users: data.users.map((user) => ({
    ...user,
    permissions: user.permissions.filter((permission) => permission !== 'parcels.editBoundary'),
  })),
};
const REFUSED = [
  ['a foreign parcel', data, FOREIGN_PARCEL_ID],
  ['an unknown parcel', data, 'parcel-999'],
  ['an own parcel without the permission', withoutPermission, OWN_PARCEL_ID],
] as const;

describe('a refused save', () => {
  it.each(REFUSED)('changes nothing for %s', (_case, tables, parcelId) => {
    openStore('user-farmer', tables);
    const before = JSON.stringify(store.getState().data);
    expect(() => {
      saveBoundary(parcelId);
    }).toThrow(AccessDeniedError);
    expect(JSON.stringify(store.getState().data)).toBe(before);
  });
});

describe('a refused reset', () => {
  it.each(REFUSED)('changes nothing for %s', (_case, tables, parcelId) => {
    openStore('user-farmer', withEditedBoundaries(tables));
    const before = JSON.stringify(store.getState().data);
    expect(() => {
      resetBoundary(parcelId);
    }).toThrow(AccessDeniedError);
    expect(JSON.stringify(store.getState().data)).toBe(before);
  });
});
