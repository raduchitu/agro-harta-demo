import { beforeEach, describe, expect, it } from 'vitest';
import { AccessDeniedError } from '@/auth/permissions';
import { generateSeed } from '@/data/generateSeed';
import type { OwnerRef } from '@/domain/types';
import { checkRoCode } from '@/features/clients/roCode';
import { RefusedError, type RefusalReason } from '@/lib/errors';
import { createAppStore } from '@/store/createAppStore';
import { addCompany, addFarmer } from '../support/newClients';

const data = generateSeed({ referenceDate: '2026-06-01' });

// In the demo data, every client has one code, and company-01 has RO900000001.
const COMPANY: OwnerRef = { kind: 'company', id: 'company-01' };
const OTHER_COMPANY: OwnerRef = { kind: 'company', id: 'company-03' };
const FARMER: OwnerRef = { kind: 'farmer', id: 'farmer-02' };
const NEW_CODE = 'RO900000099';

const refusedWith = (reason: RefusalReason) =>
  expect.objectContaining({ name: 'RefusedError', reason }) as RefusedError;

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

beforeEach(() => {
  stored = '';
  store = createAppStore(data, storage);
});

describe('adding an RO identifier', () => {
  it('puts it last with its own id, and keeps it in the browser', () => {
    const company = addCompany(state());
    const farmer = addFarmer(state());
    const before = state().data;
    const companyRoId = state().addRoIdentifier({ code: NEW_CODE, owner: company });
    const farmerRoId = state().addRoIdentifier({ code: 'RO900000098', owner: farmer });

    const expected = {
      ...before,
      roIdentifiers: [
        ...data.roIdentifiers,
        { id: companyRoId, code: NEW_CODE, owner: company },
        { id: farmerRoId, code: 'RO900000098', owner: farmer },
      ],
    };
    expect(companyRoId).not.toBe(farmerRoId);
    expect(state().data).toEqual(expected);
    expect(createAppStore(data, storage).getState().data).toEqual(expected);
  });

  it('never changes an existing one, also with its id', () => {
    const owner = addFarmer(state());
    const id = state().addRoIdentifier({ id: 'ro-01', code: NEW_CODE, owner });
    expect(id).not.toBe('ro-01');
    expect(state().data.roIdentifiers).toEqual([
      ...data.roIdentifiers,
      { id, code: NEW_CODE, owner },
    ]);
  });

  it.each<[string, OwnerRef]>([
    ['a company', COMPANY],
    ['a farmer', FARMER],
  ])('is refused for %s with a code', (_name, owner) => {
    expect(() => state().addRoIdentifier({ code: NEW_CODE, owner })).toThrow(
      refusedWith('secondRoCode'),
    );
    expect(state().data).toBe(data);
  });

  it.each(['ABC', '', 'RO90000009'])('is refused without a form for the code "%s"', (code) => {
    const owner = addCompany(state());
    const before = state().data;
    expect(() => state().addRoIdentifier({ code, owner })).toThrow(refusedWith('invalidRoCode'));
    expect(state().data).toBe(before);
  });

  it.each(['user-company', 'user-farmer'])('is refused for %s, also for the own client', (user) => {
    state().switchUser(user);
    for (const owner of [COMPANY, { kind: 'farmer', id: 'farmer-01' } as const]) {
      expect(() => state().addRoIdentifier({ code: NEW_CODE, owner })).toThrow(AccessDeniedError);
    }
    expect(state().data).toBe(data);
  });

  it.each<OwnerRef>([
    { kind: 'company', id: 'company-99' },
    { kind: 'farmer', id: 'farmer-99' },
    { kind: 'farmer', id: 'company-01' },
  ])('is refused for an unknown client: $kind $id', (owner) => {
    expect(() => state().addRoIdentifier({ code: NEW_CODE, owner })).toThrow(AccessDeniedError);
    expect(state().data).toBe(data);
  });
});

/** The form and the store each correct the typing, so every case runs through both. */
describe('a typed RO code', () => {
  it.each([NEW_CODE, ' ro900000099 ', 'Ro900000099\t'])('is corrected: "%s"', (typed) => {
    expect(checkRoCode(typed, data.roIdentifiers)).toEqual({ code: NEW_CODE, error: null });
    const id = state().addRoIdentifier({ code: typed, owner: addCompany(state()) });
    expect(state().data.roIdentifiers.find((ro) => ro.id === id)?.code).toBe(NEW_CODE);
  });

  it.each(['RO900000001', 'ro900000001', ' ro900000001 '])(
    'is refused when a client has it: "%s"',
    (typed) => {
      expect(checkRoCode(typed, data.roIdentifiers)).toEqual({ code: null, error: 'taken' });
      for (const owner of [COMPANY, OTHER_COMPANY, FARMER]) {
        const add = () => state().addRoIdentifier({ code: typed, owner });
        expect(add).toThrow(RefusedError);
        expect(add).toThrow(expect.objectContaining({ reason: 'duplicate' }) as RefusedError);
      }
      expect(state().data).toBe(data);
    },
  );

  it('is refused the second time, also for the same client', () => {
    const owner = addCompany(state());
    state().addRoIdentifier({ code: NEW_CODE, owner });
    const before = state().data;
    expect(checkRoCode(NEW_CODE, before.roIdentifiers).error).toBe('taken');
    expect(() => state().addRoIdentifier({ code: NEW_CODE, owner })).toThrow(
      refusedWith('duplicate'),
    );
    expect(state().data).toBe(before);
  });

  it.each(['RO900000099', 'RO9000000999', 'RO900000000000099', 'RO000000001', ' ro9000000999 '])(
    'is accepted with at least nine digits, and keeps every zero: "%s"',
    (typed) => {
      const code = typed.trim().toUpperCase();
      expect(checkRoCode(typed, data.roIdentifiers)).toEqual({ code, error: null });
      const id = state().addRoIdentifier({ code: typed, owner: addCompany(state()) });
      expect(state().data.roIdentifiers.at(-1)).toMatchObject({ id, code });
    },
  );

  it.each(['', '  ', 'ABC', 'RO90000009', '900000099', 'RO 900000099', 'RO90000009A'])(
    'is refused by the form with fewer than nine digits after RO: "%s"',
    (typed) => {
      expect(checkRoCode(typed, data.roIdentifiers)).toEqual({ code: null, error: 'invalid' });
    },
  );
});
