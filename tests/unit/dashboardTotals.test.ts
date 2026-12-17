import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import type { Company, DemoData } from '@/domain/types';
import {
  clientCounts,
  cropGroups,
  recentImports,
  statusGroups,
} from '@/features/dashboard/dashboardTotals';
import type { ClientFilter, ParcelSummary } from '@/store';
import { summarizeParcel } from '@/store/parcelSummary';
import { filterParcels, scopeData, type ScopedData } from '@/store/scope';

const TODAY = '2026-06-01';
const data = generateSeed({ referenceDate: TODAY });

function scopeOf(userId: string, given: DemoData = data): ScopedData {
  const user = given.users.find(({ id }) => id === userId);
  if (!user) throw new Error(`No user ${userId}`);
  return scopeData(given, user);
}

const admin = scopeOf('user-admin');

/** The summaries of the parcels under the choice, as the dashboard calculates them. */
function summariesUnder(scoped: ScopedData, filter: ClientFilter | null): ParcelSummary[] {
  return filterParcels(scoped, filter).map((parcel) => summarizeParcel(parcel, scoped, TODAY));
}

const totalHa = (summaries: ParcelSummary[]) =>
  summaries.reduce((sum, { areaHa }) => sum + areaHa, 0);
const sumOf = (groups: { areaHa: number }[]) => groups.reduce((sum, { areaHa }) => sum + areaHa, 0);

const HOLDING: ClientFilter = { kind: 'holding', id: 'holding-01' };
const COMPANY: ClientFilter = { kind: 'company', id: 'company-01' };
const FARMER: ClientFilter = { kind: 'farmer', id: 'farmer-01' };
const RO_CODE: ClientFilter = { kind: 'roIdentifier', id: 'ro-03' };

/** A company without an APIA code, so without parcels and imports. */
const NEW_COMPANY: Company = {
  id: 'company-new',
  name: 'Companie Test SRL',
  taxId: 'TEST-0001',
  county: 'Dolj',
  holdingId: null,
};
const withNewCompany = scopeOf('user-admin', {
  ...data,
  companies: [...data.companies, NEW_COMPANY],
});

/** Every node of the client tree of this scope. */
function clientNodes(scoped: ScopedData): ClientFilter[] {
  return [
    ...scoped.holdings.map(({ id }) => ({ kind: 'holding' as const, id })),
    ...scoped.companies.map(({ id }) => ({ kind: 'company' as const, id })),
    ...scoped.farmers.map(({ id }) => ({ kind: 'farmer' as const, id })),
    ...scoped.roIdentifiers.map(({ id }) => ({ kind: 'roIdentifier' as const, id })),
  ];
}

const USERS = ['user-admin', 'user-company', 'user-farmer'];

describe('client counts', () => {
  it.each([
    ['the administrator without a choice', admin, null, [2, 4, 3], 40],
    ['the administrator with a holding', admin, HOLDING, [1, 2, 0], 16],
    ['the administrator with a company', admin, COMPANY, [0, 1, 0], 10],
    ['the administrator with an APIA code, which counts its owner', admin, RO_CODE, [0, 1, 0], 6],
    ['the administrator with a farmer', admin, FARMER, [0, 0, 1], 4],
    ['the company user without a choice', scopeOf('user-company'), null, [1, 1, 0], 10],
    ['the company user with its holding', scopeOf('user-company'), HOLDING, [1, 1, 0], 10],
    ['the farmer without a choice', scopeOf('user-farmer'), null, [0, 0, 1], 4],
    [
      'the farmer with an own APIA code',
      scopeOf('user-farmer'),
      { kind: 'roIdentifier', id: 'ro-06' },
      [0, 0, 1],
      4,
    ],
  ] as const)('count %s', (_case, scoped, filter, [holdings, companies, farmers], parcels) => {
    expect(clientCounts(scoped, filter)).toEqual({ holdings, companies, farmers });
    expect(filterParcels(scoped, filter)).toHaveLength(parcels);
  });

  it('count a chosen client without parcels', () => {
    const filter: ClientFilter = { kind: 'company', id: NEW_COMPANY.id };
    expect(clientCounts(withNewCompany, filter)).toEqual({ holdings: 0, companies: 1, farmers: 0 });
    expect(filterParcels(withNewCompany, filter)).toHaveLength(0);
  });

  it.each([
    ['holding', { kind: 'holding', id: 'holding-02' }],
    ['company', { kind: 'company', id: 'company-02' }],
    ['farmer', { kind: 'farmer', id: 'farmer-02' }],
    ['APIA code', { kind: 'roIdentifier', id: 'ro-03' }],
  ] as const)('count nothing for a %s outside the scope', (_case, filter) => {
    expect(clientCounts(scopeOf('user-company'), filter)).toEqual({
      holdings: 0,
      companies: 0,
      farmers: 0,
    });
  });
});

describe('chart groups', () => {
  it.each([
    ['user-admin', 1294.71],
    ['user-company', 278.11],
    ['user-farmer', 185.77],
  ])('add up to the total hectares of %s', (userId, expectedHa) => {
    const scoped = scopeOf(userId);
    const summaries = summariesUnder(scoped, null);
    expect(totalHa(summaries)).toBeCloseTo(expectedHa, 2);
    expect(sumOf(cropGroups(summaries))).toBeCloseTo(totalHa(summaries), 9);
    expect(sumOf(statusGroups(summaries))).toBeCloseTo(totalHa(summaries), 9);
  });

  it('add up to the total under every client of every role', () => {
    for (const userId of USERS) {
      const scoped = scopeOf(userId);
      for (const filter of clientNodes(scoped)) {
        const summaries = summariesUnder(scoped, filter);
        expect(sumOf(cropGroups(summaries))).toBeCloseTo(totalHa(summaries), 9);
        expect(statusGroups(summaries)).toHaveLength(3);
        expect(sumOf(statusGroups(summaries))).toBeCloseTo(totalHa(summaries), 9);
      }
    }
  });

  it('list the crops with parcels in the order of the crop types, then those without a crop', () => {
    const summaries = summariesUnder(admin, null);
    const [first, second, third] = summaries;
    if (!first || !second || !third) throw new Error('No parcels');
    const groups = cropGroups([
      { ...first, crop: null, areaHa: 1 },
      { ...second, crop: 'alfalfa', areaHa: 2 },
      { ...third, crop: 'wheat', areaHa: 3 },
      { ...third, id: 'parcel-x', crop: 'wheat', areaHa: 4 },
    ]);
    expect(groups).toEqual([
      { crop: 'wheat', areaHa: 7 },
      { crop: 'alfalfa', areaHa: 2 },
      { crop: null, areaHa: 1 },
    ]);
  });

  it('have no crop group and three empty status groups without parcels', () => {
    expect(cropGroups([])).toEqual([]);
    expect(statusGroups([])).toEqual([
      { status: 'insured', areaHa: 0 },
      { status: 'attention', areaHa: 0 },
      { status: 'uninsured', areaHa: 0 },
    ]);
  });

  it('give each status its parcels, in the order insured, attention, uninsured', () => {
    const [first, second, third] = summariesUnder(admin, null);
    if (!first || !second || !third) throw new Error('No parcels');
    expect(
      statusGroups([
        { ...first, status: 'uninsured', areaHa: 1 },
        { ...second, status: 'insured', areaHa: 2 },
        { ...third, status: 'uninsured', areaHa: 4 },
      ]),
    ).toEqual([
      { status: 'insured', areaHa: 2 },
      { status: 'attention', areaHa: 0 },
      { status: 'uninsured', areaHa: 5 },
    ]);
  });
});

describe('recent imports', () => {
  const fileOf = (code: string, suffix = '') => `parcele_${code}${suffix}_demo.zip`;

  it('are the five newest of the scope, newest first', () => {
    const imports = recentImports(admin, null);
    expect(imports.map(({ fileName }) => fileName)).toEqual([
      fileOf('RO900000008'),
      fileOf('RO900000007'),
      fileOf('RO900000006'),
      fileOf('RO900000005'),
      fileOf('RO900000004'),
    ]);
    expect(imports[0]).toEqual({
      id: 'import-ro-08',
      fileName: fileOf('RO900000008'),
      client: 'Vasile Dumitru (demo)',
      importedAt: data.imports.find(({ id }) => id === 'import-ro-08')?.importedAt,
    });
  });

  it.each([
    ['the company', admin, COMPANY],
    ['the APIA code', admin, { kind: 'roIdentifier', id: 'ro-01' } as const],
    ['the company user without a choice', scopeOf('user-company'), null],
  ])('of %s are both imports of RO900000001, newest first', (_case, scoped, filter) => {
    expect(recentImports(scoped, filter)).toEqual([
      expect.objectContaining({
        fileName: fileOf('RO900000001', '_2'),
        client: 'Agro Farm SRL (demo)',
      }),
      expect.objectContaining({ fileName: fileOf('RO900000001'), client: 'Agro Farm SRL (demo)' }),
    ]);
  });

  it('are those of the companies of a chosen holding', () => {
    expect(recentImports(admin, HOLDING).map(({ fileName }) => fileName)).toEqual([
      fileOf('RO900000003'),
      fileOf('RO900000001', '_2'),
      fileOf('RO900000001'),
    ]);
  });

  it('are none for a client without imports, or a choice outside the scope', () => {
    expect(recentImports(withNewCompany, { kind: 'company', id: NEW_COMPANY.id })).toEqual([]);
    expect(recentImports(scopeOf('user-company'), { kind: 'company', id: 'company-02' })).toEqual(
      [],
    );
  });

  it('name no client when the owner of the code is missing', () => {
    const scoped = { ...admin, farmers: admin.farmers.filter(({ id }) => id !== 'farmer-03') };
    expect(recentImports(scoped, null)[0]?.client).toBeNull();
  });

  it('follow the same choice as the parcels, for every client of every role', () => {
    for (const userId of USERS) {
      const scoped = scopeOf(userId);
      for (const filter of [null, ...clientNodes(scoped)]) {
        const parcelCodes = new Set(
          filterParcels(scoped, filter).map(({ roIdentifierId }) => roIdentifierId),
        );
        const importCodes = recentImports(scoped, filter).map(
          ({ id }) => scoped.imports.find((record) => record.id === id)?.roIdentifierId,
        );
        expect(importCodes.every((code) => code !== undefined && parcelCodes.has(code))).toBe(true);
        // Every demo code has an import, and no choice under the scope has more than five.
        if (filter) expect(new Set(importCodes)).toEqual(parcelCodes);
      }
    }
  });
});
