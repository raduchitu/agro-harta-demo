import { beforeEach, describe, expect, it } from 'vitest';
import { AccessDeniedError } from '@/auth/permissions';
import { generateSeed } from '@/data/generateSeed';
import { currentCrop } from '@/domain/parcel';
import type { Crop, DemoData } from '@/domain/types';
import { createAppStore } from '@/store/createAppStore';
import type { Draft } from '@/store/types';

const THIS_YEAR = 2026;
const data = generateSeed({ referenceDate: `${String(THIS_YEAR)}-06-01` });

// Parcels 016 and 017 belong to company-01, parcels 019 and 020 to farmer-01.
const PARCEL_ID = 'parcel-016';
const FARMER_PARCEL_ID = 'parcel-019';
const OTHER_FARMER_PARCEL_ID = 'parcel-020';

const draft = (values: Partial<Draft<Crop>> = {}): Draft<Crop> => ({
  parcelId: PARCEL_ID,
  type: 'rapeseed',
  seasonYear: THIS_YEAR,
  kind: 'main',
  cultivatedAreaHa: 12.5,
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

function openStore(userId: string, tables: DemoData = data) {
  stored = '';
  store = createAppStore(tables, storage);
  store.getState().switchUser(userId);
}

const saveCrop = (crop: Draft<Crop>) => {
  store.getState().saveCrop(crop);
};
const crops = () => store.getState().data.crops;
const cropsOf = (parcelId: string, seasonYear: number) =>
  crops().filter((crop) => crop.parcelId === parcelId && crop.seasonYear === seasonYear);
const mainCropId = (parcelId: string) =>
  data.crops.find((crop) => crop.parcelId === parcelId && crop.seasonYear === THIS_YEAR)?.id ?? '';

beforeEach(() => {
  openStore('user-company');
});

describe('saving a crop', () => {
  it('replaces the record of the same season and kind, keeps its id and changes no other crop', () => {
    const others = crops().filter(({ id }) => id !== mainCropId(PARCEL_ID));
    saveCrop(draft());
    expect(cropsOf(PARCEL_ID, THIS_YEAR)).toEqual([{ ...draft(), id: mainCropId(PARCEL_ID) }]);
    expect(crops()).toHaveLength(data.crops.length);
    expect(crops()).toEqual(expect.arrayContaining(others));
  });

  it('gives the same result for an edit, which names the record', () => {
    saveCrop(draft({ id: mainCropId(PARCEL_ID) }));
    expect(cropsOf(PARCEL_ID, THIS_YEAR)).toEqual([{ ...draft(), id: mainCropId(PARCEL_ID) }]);
  });

  it('is kept in the browser', () => {
    saveCrop(draft());
    expect(createAppStore(data, storage).getState().data.crops).toEqual(crops());
  });

  it('for a past season keeps the current crop', () => {
    const current = currentCrop(crops(), PARCEL_ID);
    saveCrop(draft({ type: 'corn', seasonYear: THIS_YEAR - 1 }));
    expect(cropsOf(PARCEL_ID, THIS_YEAR - 1)).toMatchObject([{ type: 'corn' }]);
    expect(currentCrop(crops(), PARCEL_ID)).toEqual(current);
  });

  it('for next year makes it the current crop and keeps the one of this year', () => {
    saveCrop(draft({ seasonYear: THIS_YEAR + 1 }));
    expect(currentCrop(crops(), PARCEL_ID)).toMatchObject(draft({ seasonYear: THIS_YEAR + 1 }));
    expect(cropsOf(PARCEL_ID, THIS_YEAR)).toHaveLength(1);
  });

  it('as a second crop adds a record with its own id and keeps the main crop', () => {
    const main = cropsOf(PARCEL_ID, THIS_YEAR);
    saveCrop(draft({ type: 'corn', kind: 'second' }));
    expect(cropsOf(PARCEL_ID, THIS_YEAR)).toHaveLength(2);
    expect(cropsOf(PARCEL_ID, THIS_YEAR)).toEqual(expect.arrayContaining(main));
    expect(currentCrop(crops(), PARCEL_ID)).toMatchObject({ type: 'corn', kind: 'second' });
    expect(new Set(crops().map(({ id }) => id)).size).toBe(crops().length);
  });

  it('as another second crop replaces only the second crop', () => {
    const main = cropsOf(PARCEL_ID, THIS_YEAR);
    saveCrop(draft({ type: 'corn', kind: 'second' }));
    saveCrop(draft({ type: 'soybean', kind: 'second' }));
    const saved = cropsOf(PARCEL_ID, THIS_YEAR);
    expect(saved.filter(({ kind }) => kind === 'second')).toMatchObject([{ type: 'soybean' }]);
    expect(saved.filter(({ kind }) => kind === 'main')).toEqual(main);
  });

  it('as a second crop needs no main crop in that season', () => {
    saveCrop(draft({ seasonYear: 2020, kind: 'second' }));
    expect(cropsOf(PARCEL_ID, 2020)).toMatchObject([{ kind: 'second' }]);
  });

  it('leaves one record when the stored data has two of the same season and kind', () => {
    const duplicate: Crop = { ...draft(), id: 'crop-duplicate' };
    openStore('user-company', { ...data, crops: [...data.crops, duplicate] });
    saveCrop(draft({ type: 'soybean' }));
    expect(cropsOf(PARCEL_ID, THIS_YEAR)).toMatchObject([{ type: 'soybean' }]);
  });
});

describe('a refused crop', () => {
  const withoutPermission: DemoData = {
    ...data,
    users: data.users.map((user) => ({
      ...user,
      permissions: user.permissions.filter((permission) => permission !== 'parcels.editRecords'),
    })),
  };

  it.each<[string, DemoData, Partial<Draft<Crop>>]>([
    ["another client's parcel", data, { parcelId: PARCEL_ID }],
    ['an unknown parcel', data, { parcelId: 'parcel-999' }],
    ['a user without the permission', withoutPermission, {}],
    ['a crop of a foreign parcel', data, { id: mainCropId(PARCEL_ID) }],
    ['a crop of another own parcel', data, { id: mainCropId(OTHER_FARMER_PARCEL_ID) }],
    ['an unknown crop', data, { id: 'crop-unknown' }],
  ])('for %s changes nothing', (_case, tables, values) => {
    openStore('user-farmer', tables);
    const before = structuredClone(store.getState().data);
    expect(() => {
      saveCrop(draft({ parcelId: FARMER_PARCEL_ID, ...values }));
    }).toThrow(AccessDeniedError);
    expect(store.getState().data).toEqual(before);
  });
});
