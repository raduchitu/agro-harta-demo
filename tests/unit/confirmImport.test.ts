import { readFileSync } from 'node:fs';
import path from 'node:path';
import i18next from 'i18next';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/app/i18n';
import { AccessDeniedError } from '@/auth/permissions';
import { generateSeed } from '@/data/generateSeed';
import { parcelWarningTexts, warningTexts } from '@/features/shp-import/importPreview';
import {
  checkParcels,
  resolveParcels,
  toImportParcels,
} from '@/features/shp-import/previewParcels';
import { parseShpZip } from '@/gis/shpImport';
import { RefusedError } from '@/lib/errors';
import { createAppStore } from '@/store/createAppStore';
import type { ImportParcel, ImportRequest } from '@/store/types';
import { addCompany } from '../support/newClients';

const SAMPLES_DIR = path.resolve(import.meta.dirname, '../../public/samples');
const data = generateSeed({ referenceDate: '2026-06-01' });
const t = i18next.getFixedT('ro', 'shpImport');

// In the demo data, company-01 has ro-01, and farmer-01 has ro-06.
const OWN_RO = 'ro-01';
const FOREIGN_RO = 'ro-03';
const FARMER_RO = 'ro-06';

/** The browser storage. It throws `refusal` for a text above the limit and keeps the old one. */
let stored = '';
let limit = Infinity;
let refusal: Error;
const storage = () => ({
  getItem: () => stored || null,
  setItem: (_key: string, text: string) => {
    if (text.length > limit) throw refusal;
    stored = text;
  },
  removeItem: () => {},
});

let store: ReturnType<typeof createAppStore>;
const state = () => store.getState();

const square = (west: number): ImportParcel['geometry'] => ({
  type: 'Polygon',
  coordinates: [
    [
      [west, 45],
      [west, 45.01],
      [west + 0.01, 45.01],
      [west + 0.01, 45],
      [west, 45],
    ],
  ],
});

const WITHOUT_CROP: ImportParcel = {
  number: '7',
  geometry: square(27),
  attributes: { nume: 'A', suprafata: 1.5, irigat: true, obs: null },
  county: 'Galați',
  locality: 'Tecuci',
  crop: null,
};
const WITH_CROP: ImportParcel = {
  ...WITHOUT_CROP,
  number: '8',
  geometry: square(28),
  crop: { type: 'twoRowBarley', seasonYear: 2026, cultivatedAreaHa: 12.34 },
};

const request = (values: Partial<ImportRequest> = {}): ImportRequest => ({
  roIdentifierId: OWN_RO,
  fileName: 'test.zip',
  crsSource: 'assumed-stereo70',
  warnings: ['Prima', 'A doua'],
  parcels: [WITHOUT_CROP, WITH_CROP],
  ...values,
});

/** What the import screen sends for a sample file, when the file and the blocks tell everything. */
async function sampleRequest(fileName: string, roIdentifierId: string): Promise<ImportRequest> {
  const shp = await parseShpZip(
    new File([readFileSync(path.join(SAMPLES_DIR, fileName))], fileName),
  );
  const resolved = resolveParcels(shp.parcels, data.physicalBlocks, 2026);
  const parcels = toImportParcels(resolved);
  const ro = data.roIdentifiers.find(({ id }) => id === roIdentifierId);
  if (!parcels || !ro) throw new Error('The request is not complete');
  return {
    roIdentifierId,
    fileName,
    crsSource: shp.crsSource,
    warnings: [
      ...warningTexts(shp, t),
      ...parcelWarningTexts(checkParcels(resolved, ro, data.parcels), ro.code, t),
    ],
    parcels,
  };
}

/** The records that the store has beyond the demo data, which must be unchanged. */
function added() {
  const { imports, parcels, crops, ...others } = state().data;
  const { imports: oldImports, parcels: oldParcels, crops: oldCrops, ...oldOthers } = data;
  expect(others).toEqual(oldOthers);
  expect(imports.slice(0, oldImports.length)).toEqual(oldImports);
  expect(parcels.slice(0, oldParcels.length)).toEqual(oldParcels);
  expect(crops.slice(0, oldCrops.length)).toEqual(oldCrops);
  return {
    imports: imports.slice(oldImports.length),
    parcels: parcels.slice(oldParcels.length),
    crops: crops.slice(oldCrops.length),
  };
}

beforeEach(() => {
  stored = '';
  limit = Infinity;
  refusal = new DOMException('The quota has been exceeded.', 'QuotaExceededError');
  store = createAppStore(data, storage);
});

describe('a confirmed import', () => {
  it.each([
    ['user-admin', 'demo-ialomita-stereo70.zip', 'ro-05', 4],
    ['user-company', 'demo-ialomita-stereo70.zip', OWN_RO, 4],
  ])('by %s stores %s with its parcels', async (userId, fileName, roIdentifierId, count) => {
    state().switchUser(userId);
    const sent = await sampleRequest(fileName, roIdentifierId);
    const before = new Date().toISOString();
    const importId = state().confirmImport(sent);
    const after = new Date().toISOString();

    const { imports, parcels, crops } = added();
    expect(imports).toEqual([
      {
        id: importId,
        roIdentifierId,
        fileName,
        importedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/) as string,
        importedByUserId: userId,
        crsSource: 'prj',
        warnings: [],
      },
    ]);
    const importedAt = imports[0]?.importedAt ?? '';
    expect(importedAt >= before && importedAt <= after).toBe(true);

    expect(parcels).toHaveLength(count);
    expect(parcels).toEqual(
      sent.parcels.map(({ number, geometry, attributes, county, locality }, index) => ({
        id: parcels[index]?.id,
        number,
        roIdentifierId,
        importId,
        county,
        locality,
        geometryOriginal: geometry,
        geometryModified: null,
        originalAttributes: attributes,
      })),
    );
    expect(new Set(state().data.parcels.map(({ id }) => id)).size).toBe(
      data.parcels.length + count,
    );
    expect(crops).toEqual([]);
  });

  it('is kept in the browser and returns its id', () => {
    const importId = state().confirmImport(request());
    expect(added().imports.map(({ id }) => id)).toEqual([importId]);
    expect(createAppStore(data, storage).getState().data).toEqual(state().data);
  });

  it('is one change of the store', () => {
    let changes = 0;
    store.subscribe(() => {
      changes += 1;
    });
    state().confirmImport(request());
    expect(changes).toBe(1);
  });

  it('keeps the table of the physical blocks, which the import screen watches', () => {
    state().confirmImport(request());
    expect(state().data.physicalBlocks).toBe(data.physicalBlocks);
  });

  it('adds a main crop only for a parcel whose crop was recognised', () => {
    state().confirmImport(request());
    const { parcels, crops } = added();
    expect(parcels.map(({ number }) => number)).toEqual(['7', '8']);
    expect(crops).toEqual([
      {
        id: expect.stringMatching(/^crop-/) as string,
        parcelId: parcels[1]?.id,
        kind: 'main',
        type: 'twoRowBarley',
        seasonYear: 2026,
        cultivatedAreaHa: 12.34,
        notes: '',
      },
    ]);
  });

  it('keeps the warnings and the crops of the preview of demo-braila-apia.zip', async () => {
    const sent = await sampleRequest('demo-braila-apia.zip', 'ro-01');
    state().confirmImport(sent);
    const { imports, parcels, crops } = added();
    expect(imports[0]?.warnings).toEqual([
      'Codul APIA (RO) din fișier (RO900000005) diferă de cel ales (RO900000001).',
    ]);
    expect(parcels.map(({ number }) => number)).toEqual(['101', '102', '103', '104', '105']);
    expect(crops.map(({ parcelId }) => parcelId)).toEqual(parcels.map(({ id }) => id));
    expect(
      crops.map(({ type, seasonYear, cultivatedAreaHa }) => ({
        type,
        seasonYear,
        cultivatedAreaHa,
      })),
    ).toEqual(sent.parcels.map(({ crop }) => crop));
  });

  it('can be repeated: the second one is added with its own parcels', () => {
    const ids = [state().confirmImport(request()), state().confirmImport(request())];
    const { imports, parcels } = added();
    expect(new Set(ids).size).toBe(2);
    expect(imports.map(({ id }) => id)).toEqual(ids);
    expect(parcels.map(({ importId }) => importId)).toEqual([ids[0], ids[0], ids[1], ids[1]]);
    expect(new Set(parcels.map(({ id }) => id)).size).toBe(4);
  });
});

describe('an import is refused', () => {
  it.each([
    ['a company user', 'a foreign RO identifier', 'user-company', FOREIGN_RO],
    ['a company user', 'an unknown RO identifier', 'user-company', 'ro-99'],
    ['an administrator', 'an unknown RO identifier', 'user-admin', 'ro-99'],
    ['a farmer', 'the own RO identifier', 'user-farmer', FARMER_RO],
  ])('for %s and %s', (_user, _ro, userId, roIdentifierId) => {
    state().switchUser(userId);
    const before = stored;
    expect(() => state().confirmImport(request({ roIdentifierId }))).toThrow(AccessDeniedError);
    expect(state().data).toBe(data);
    expect(stored).toBe(before);
  });
});

describe('a storage that refuses the import', () => {
  /** An earlier change is stored, and nothing larger fits. Returns what must stay. */
  function fillStorage() {
    state().addRoIdentifier({ code: 'RO900000099', owner: addCompany(state()) });
    limit = stored.length;
    return { memory: state().data, browser: stored };
  }

  it('leaves the earlier data in memory and in the browser', () => {
    const { memory, browser } = fillStorage();
    const confirm = () => state().confirmImport(request());
    expect(confirm).toThrow(RefusedError);
    expect(confirm).toThrow(expect.objectContaining({ reason: 'storageFull' }) as RefusedError);
    expect(state().data).toBe(memory);
    expect(stored).toBe(browser);
  });

  it('gives the same reason when the earlier data in memory does not fit either', () => {
    const owner = addCompany(state(), 2);
    const { browser } = fillStorage();
    const code = 'RO900000098';
    // A full storage outside an import keeps the change in memory (AD-10).
    expect(() => state().addRoIdentifier({ code, owner })).toThrow(refusal);
    const memory = state().data;
    const roIdentifierId = memory.roIdentifiers.find((ro) => ro.code === code)?.id ?? '';

    const confirm = () => state().confirmImport(request({ roIdentifierId }));
    expect(confirm).toThrow(RefusedError);
    expect(confirm).toThrow(expect.objectContaining({ reason: 'storageFull' }) as RefusedError);
    expect(state().data).toBe(memory);
    expect(stored).toBe(browser);
  });

  it('stores the import once when there is space again', () => {
    fillStorage();
    expect(() => state().confirmImport(request())).toThrow(RefusedError);
    limit = Infinity;
    const importId = state().confirmImport(request());
    const { imports, parcels } = state().data;
    expect(imports.slice(data.imports.length).map(({ id }) => id)).toEqual([importId]);
    expect(parcels).toHaveLength(data.parcels.length + 2);
    expect(createAppStore(data, storage).getState().data).toEqual(state().data);
  });

  it.each([
    ['another DOMException', new DOMException('Denied', 'SecurityError')],
    ['another error', new TypeError('Broken')],
  ])('with %s gives the same error and leaves the earlier data', (_name, error) => {
    const { memory, browser } = fillStorage();
    refusal = error;
    let thrown: unknown;
    try {
      state().confirmImport(request());
    } catch (caught) {
      thrown = caught;
    }
    expect(thrown).toBe(error);
    expect(state().data).toBe(memory);
    expect(stored).toBe(browser);
  });
});
