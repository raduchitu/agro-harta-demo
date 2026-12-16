import { beforeEach, describe, expect, it } from 'vitest';
import { AccessDeniedError } from '@/auth/permissions';
import { generateSeed } from '@/data/generateSeed';
import type { DemoData, OwnerRef } from '@/domain/types';
import { RefusedError, type RefusalReason } from '@/lib/errors';
import { createAppStore } from '@/store/createAppStore';
import { addCompany } from '../support/newClients';

const data = generateSeed({ referenceDate: '2026-06-01' });
const CODE = 'RO900000099';
const NEW_CODE = 'RO900000098';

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
/** An RO identifier without imports and parcels. */
let unused: { id: string; owner: OwnerRef };

const refusedWith = (reason: RefusalReason) =>
  expect.objectContaining({ name: 'RefusedError', reason }) as RefusedError;

/** The correction is refused for this reason, and the data stays. */
function expectRefused(id: string, code: string, reason: RefusalReason) {
  const before = state().data;
  expect(() => {
    state().correctRoIdentifier(id, code);
  }).toThrow(refusedWith(reason));
  expect(state().data).toBe(before);
}

beforeEach(() => {
  stored = '';
  store = createAppStore(data, storage);
  const owner = addCompany(state());
  unused = { id: state().addRoIdentifier({ code: CODE, owner }), owner };
});

describe('the correction of an unused APIA code', () => {
  it('replaces the code only, keeps it in the browser and frees the earlier one', () => {
    const before = state().data;
    state().correctRoIdentifier(unused.id, ' ro900000098 ');
    const expected = {
      ...before,
      roIdentifiers: [...data.roIdentifiers, { ...unused, code: NEW_CODE }],
    };
    expect(state().data).toEqual(expected);
    expect(createAppStore(data, storage).getState().data).toEqual(expected);

    const owner = addCompany(state(), 2);
    state().addRoIdentifier({ code: CODE, owner });
    expect(state().data.roIdentifiers.at(-1)).toMatchObject({ code: CODE, owner });
  });

  it('can save the same code', () => {
    const before = state().data;
    state().correctRoIdentifier(unused.id, CODE);
    expect(state().data).toEqual(before);
  });

  it.each<[string, RefusalReason]>([
    ['ABC', 'invalidRoCode'],
    ['', 'invalidRoCode'],
    ['RO90000009', 'invalidRoCode'],
    ['RO900000001', 'duplicate'],
    [' ro900000001 ', 'duplicate'],
  ])('is refused for "%s": %s', (code, reason) => {
    expectRefused(unused.id, code, reason);
  });

  it('is refused for an unknown id', () => {
    const before = state().data;
    expect(() => {
      state().correctRoIdentifier('ro-99', NEW_CODE);
    }).toThrow(AccessDeniedError);
    expect(state().data).toBe(before);
  });

  it('is refused for a company user, also for the own company', () => {
    state().updateUserAccess('user-company', {
      permissions: ['shp.import'],
      scope: [unused.owner],
    });
    state().switchUser('user-company');
    const before = state().data;
    expect(() => {
      state().correctRoIdentifier(unused.id, NEW_CODE);
    }).toThrow(AccessDeniedError);
    expect(state().data).toBe(before);
  });
});

describe('the correction of a used APIA code', () => {
  /** `ro-01` has an import and parcels in the demo data. */
  const withOnly = (kept: 'imports' | 'parcels'): DemoData => ({
    ...data,
    imports: kept === 'imports' ? data.imports : [],
    parcels: kept === 'parcels' ? data.parcels : [],
  });

  it.each([
    ['an import and parcels', data],
    ['parcels only', withOnly('parcels')],
    ['an import only', withOnly('imports')],
  ])('is refused with %s', (_name, tables) => {
    stored = '';
    store = createAppStore(tables, storage);
    expectRefused('ro-01', NEW_CODE, 'usedRoCode');
  });

  it('is refused for a known code too', () => {
    expectRefused('ro-01', 'RO900000003', 'usedRoCode');
  });
});
