import { beforeEach, describe, expect, it } from 'vitest';
import { AccessDeniedError } from '@/auth/permissions';
import { generateSeed } from '@/data/generateSeed';
import type { Company, DemoData, Farmer, Holding } from '@/domain/types';
import { checkClientForm, EMPTY_CLIENT_FORM } from '@/features/clients/clientForm';
import { RefusedError } from '@/lib/errors';
import { createAppStore } from '@/store/createAppStore';
import type { ClientFilter, Draft } from '@/store/types';

const data = generateSeed({ referenceDate: '2026-06-01' });

// In the demo data, company-01 is in holding-01 and has parcel 006; company-04 is independent.
const COMPANY_ID = 'company-01';
const INDEPENDENT_ID = 'company-04';
const HOLDING_ID = 'holding-01';
const OTHER_HOLDING_ID = 'holding-02';
const PARCEL_ID = 'parcel-006';

const newCompany = (values: Partial<Draft<Company>> = {}): Draft<Company> => ({
  name: 'Companie test',
  taxId: 'TEST-1',
  county: 'Dolj',
  holdingId: null,
  ...values,
});
const newFarmer = (values: Partial<Draft<Farmer>> = {}): Draft<Farmer> => ({
  name: 'Fermier test',
  cnp: 'TEST-2',
  county: 'Dolj',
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
const state = () => store.getState();

function openStore(userId = 'user-admin', tables: DemoData = data) {
  stored = '';
  store = createAppStore(tables, storage);
  state().switchUser(userId);
}

function recordOf<T extends { id: string }>(records: T[], id: string): T {
  const record = records.find((candidate) => candidate.id === id);
  if (!record) throw new Error(`No record ${id}`);
  return record;
}
const company = (id: string) => recordOf(state().data.companies, id);
const farmer = (id: string) => recordOf(state().data.farmers, id);
const holding = (id: string) => recordOf(state().data.holdings, id);

/** The action is refused as a duplicate, and nothing changes. */
function expectDuplicate(save: () => void) {
  const before = state().data;
  expect(save).toThrow(expect.objectContaining({ reason: 'duplicate' }) as RefusedError);
  expect(save).toThrow(RefusedError);
  expect(state().data).toBe(before);
}

beforeEach(() => {
  openStore();
});

describe('saving a new client', () => {
  it('adds it at the end of its table with its own id, and keeps it in the browser', () => {
    const holdingId = state().saveHolding({ name: 'Holding test' });
    const companyId = state().saveCompany(newCompany({ holdingId }));
    const farmerId = state().saveFarmer(newFarmer());

    const expected: DemoData = {
      ...data,
      holdings: [...data.holdings, { id: holdingId, name: 'Holding test' }],
      companies: [...data.companies, { ...newCompany({ holdingId }), id: companyId }],
      farmers: [...data.farmers, { ...newFarmer(), id: farmerId }],
    };
    expect(state().data).toEqual(expected);
    expect(new Set([holdingId, companyId, farmerId]).size).toBe(3);
    expect(createAppStore(data, storage).getState().data).toEqual(expected);
  });
});

describe('saving a changed client', () => {
  it('replaces it in its place and changes nothing else', () => {
    const [firstHolding, ...holdings] = data.holdings;
    const [firstCompany, ...companies] = data.companies;
    const [firstFarmer, ...farmers] = data.farmers;
    if (!firstHolding || !firstCompany || !firstFarmer) throw new Error('No clients');
    const changedHolding: Holding = { ...firstHolding, name: 'Holding nou' };
    const changedCompany: Company = { ...firstCompany, name: 'Firmă nouă', taxId: 'TEST-9' };
    const changedFarmer: Farmer = { ...firstFarmer, name: 'Fermier nou', cnp: 'TEST-8' };

    expect(state().saveHolding(changedHolding)).toBe(firstHolding.id);
    expect(state().saveCompany(changedCompany)).toBe(firstCompany.id);
    expect(state().saveFarmer(changedFarmer)).toBe(firstFarmer.id);

    expect(state().data).toEqual({
      ...data,
      holdings: [changedHolding, ...holdings],
      companies: [changedCompany, ...companies],
      farmers: [changedFarmer, ...farmers],
    });
  });

  it('moves an independent company to a holding and back', () => {
    const before = company(INDEPENDENT_ID);
    state().saveCompany({ ...before, holdingId: HOLDING_ID });
    expect(company(INDEPENDENT_ID).holdingId).toBe(HOLDING_ID);
    state().saveCompany({ ...company(INDEPENDENT_ID), holdingId: null });
    expect(state().data).toEqual(data);
  });

  it('accepts its own name, CUI and CNP, and leaves the county of its parcels', () => {
    state().saveHolding({ ...holding(HOLDING_ID) });
    state().saveCompany({ ...company(COMPANY_ID), county: 'Dolj' });
    state().saveFarmer({ ...farmer('farmer-01'), county: 'Dolj' });
    expect(company(COMPANY_ID)).toMatchObject({ taxId: 'DEMO-0001', county: 'Dolj' });
    expect(farmer('farmer-01')).toMatchObject({ cnp: 'DEMO-1001', county: 'Dolj' });
    expect(state().data.parcels).toEqual(data.parcels);
  });
});

describe('the selected parcel', () => {
  const selectUnder = (clientFilter: ClientFilter | null) => {
    state().setClientFilter(clientFilter);
    state().selectParcel(PARCEL_ID);
  };
  const IN_HOLDING: ClientFilter = { kind: 'holding', id: HOLDING_ID };

  it('is cleared when its company leaves the holding that filters the map', () => {
    selectUnder(IN_HOLDING);
    state().saveCompany({ ...company(COMPANY_ID), holdingId: OTHER_HOLDING_ID });
    expect(state().selectedParcelId).toBeNull();
    expect(state().clientFilter).toEqual(IN_HOLDING);
  });

  it('stays when another company leaves the holding that filters the map', () => {
    selectUnder(IN_HOLDING);
    state().saveCompany({ ...company('company-02'), holdingId: OTHER_HOLDING_ID });
    expect(state().selectedParcelId).toBe(PARCEL_ID);
    expect(state().clientFilter).toEqual(IN_HOLDING);
  });

  it.each<[string, ClientFilter | null, Partial<Company>]>([
    ['only the county changes', IN_HOLDING, { county: 'Dolj' }],
    [
      'the filter is the company itself',
      { kind: 'company', id: COMPANY_ID },
      { holdingId: OTHER_HOLDING_ID },
    ],
    ['there is no filter', null, { holdingId: OTHER_HOLDING_ID }],
  ])('stays when %s', (_case, filter, change) => {
    selectUnder(filter);
    state().saveCompany({ ...company(COMPANY_ID), ...change });
    expect(state().selectedParcelId).toBe(PARCEL_ID);
    expect(state().clientFilter).toEqual(filter);
  });
});

describe('a refused save', () => {
  it.each(['user-company', 'user-farmer'])('changes nothing for %s', (userId) => {
    openStore(userId);
    const saves = [
      () => state().saveHolding({ name: 'Holding test' }),
      () => state().saveCompany(newCompany()),
      () => state().saveFarmer(newFarmer()),
      // Also not the own client.
      () => state().saveCompany({ ...company(COMPANY_ID), name: 'Firmă nouă' }),
      () => state().saveFarmer({ ...farmer('farmer-01'), name: 'Fermier nou' }),
    ];
    for (const save of saves) expect(save).toThrow(AccessDeniedError);
    expect(state().data).toEqual(data);
  });

  it('changes nothing for an unknown id', () => {
    const saves = [
      () => state().saveHolding({ id: 'holding-99', name: 'Holding test' }),
      () => state().saveCompany(newCompany({ id: 'company-99' })),
      () => state().saveFarmer(newFarmer({ id: 'farmer-99' })),
    ];
    for (const save of saves) expect(save).toThrow(AccessDeniedError);
    expect(state().data).toEqual(data);
  });
});

/** The form and the store each have the comparison rules, so every case runs through both. */
describe('a value that another client has', () => {
  /** What the form says about the value, or no error. */
  const formErrors = (
    type: 'holding' | 'company' | 'farmer',
    values: { id?: string; name: string; taxId?: string; cnp?: string },
  ) => {
    const { id, ...fields } = values;
    const form = { ...EMPTY_CLIENT_FORM, taxId: 'TEST-1', cnp: 'TEST-2', county: 'Dolj' as const };
    return checkClientForm(type, id, { ...form, ...fields }, state().data).errors;
  };

  it.each([
    ['the same name', 'Dobrogea Agri Holding (demo)'],
    ['capital letters and outer spaces', '  DOBROGEA AGRI HOLDING (DEMO) '],
  ])('is refused as the name of a holding: %s', (_case, name) => {
    for (const id of [{}, { id: HOLDING_ID }]) {
      expect(formErrors('holding', { ...id, name })).toEqual({ name: 'nameTaken' });
      expectDuplicate(() => state().saveHolding({ ...id, name }));
    }
  });

  it.each([
    ['the same name', 'Green Fields SRL (demo)'],
    ['capital letters and outer spaces', '  GREEN FIELDS SRL (DEMO) '],
  ])('is refused as the name of a company: %s', (_case, name) => {
    for (const id of [{}, { id: COMPANY_ID }]) {
      expect(formErrors('company', { ...id, name })).toEqual({ name: 'nameTaken' });
      expectDuplicate(() => state().saveCompany(newCompany({ ...id, name })));
    }
  });

  it.each([
    ['DEMO-0001', 'DEMO-0001'],
    ['DEMO-0001', ' demo-0001 '],
    ['12345678', 'RO12345678'],
    ['12345678', 'ro 12345678'],
    ['RO12345678', '12345678'],
  ])('is refused as a CUI: after %s, "%s"', (taken, taxId) => {
    if (taken !== 'DEMO-0001') {
      state().saveCompany(newCompany({ name: 'Prima companie', taxId: taken }));
    }
    for (const id of [{}, { id: INDEPENDENT_ID }]) {
      const other = { ...id, name: 'Altă companie', taxId };
      expect(formErrors('company', other)).toEqual({ taxId: 'taxIdTaken' });
      expectDuplicate(() => state().saveCompany(newCompany(other)));
    }
  });

  it.each(['DEMO-1001', ' demo-1001 '])('is refused as a CNP: "%s"', (cnp) => {
    for (const id of [{}, { id: 'farmer-02' }]) {
      expect(formErrors('farmer', { ...id, name: 'Fermier test', cnp })).toEqual({
        cnp: 'cnpTaken',
      });
      expectDuplicate(() => state().saveFarmer(newFarmer({ ...id, cnp })));
    }
  });

  it('is accepted as another CUI, which is saved as typed', () => {
    state().saveCompany(newCompany({ name: 'Prima companie', taxId: '12345678' }));
    const other = newCompany({ name: 'Altă companie', taxId: 'RO12345679' });
    expect(formErrors('company', other)).toEqual({});
    expect(company(state().saveCompany(other)).taxId).toBe('RO12345679');
  });

  it('is accepted as the name of a farmer, and as the name of another client type', () => {
    const sameName = { name: 'Maria Ionescu (demo)', cnp: 'DEMO-1099' };
    expect(formErrors('farmer', sameName)).toEqual({});
    expect(farmer(state().saveFarmer(newFarmer(sameName))).name).toBe(sameName.name);

    const { name } = holding(HOLDING_ID);
    expect(formErrors('company', { name })).toEqual({});
    expect(company(state().saveCompany(newCompany({ name }))).name).toBe(name);
  });
});
