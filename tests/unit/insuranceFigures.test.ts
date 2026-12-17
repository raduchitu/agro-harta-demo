import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import type { Company, InsurancePolicy } from '@/domain/types';
import {
  chosenClient,
  filterOptions,
  formatPercent,
  insuranceFigures,
  insuranceRows,
  listedCompanies,
  shownClients,
  type ShownClients,
} from '@/features/insurance/insuranceFigures';
import {
  matchesCoverageFilters,
  NO_COVERAGE_FILTERS,
  type CoverageFilters,
} from '@/lib/parcelFigures';
import type { ClientFilter, ParcelSummary } from '@/store';
import { summarizeParcel } from '@/store/parcelSummary';
import { filterParcels, scopeData } from '@/store/scope';

const TODAY = '2026-06-01';
const data = generateSeed({ referenceDate: TODAY });
const admin = data.users.find(({ id }) => id === 'user-admin');
if (!admin) throw new Error('No administrator');
const scoped = scopeData(data, admin);
const summaries: ParcelSummary[] = scoped.parcels.map((parcel) =>
  summarizeParcel(parcel, scoped, TODAY),
);

/** The rows of the insurance screen under a client choice and filters. */
function rowsFor(filters: Partial<CoverageFilters>, client: ClientFilter | null = null) {
  const clientIds = new Set(filterParcels(scoped, client).map(({ id }) => id));
  return insuranceRows(
    summaries.filter(
      (summary) =>
        clientIds.has(summary.id) &&
        matchesCoverageFilters(summary, { ...NO_COVERAGE_FILTERS, ...filters }),
    ),
    scoped.policies,
  );
}

const sumOf = (values: number[]) => values.reduce((sum, value) => sum + value, 0);

describe('the figures', () => {
  it('without a filter: 1294,71 ha, 809,34 insured, 485,37 uninsured, 62,5 %, 27 and 13 parcels', () => {
    const rows = rowsFor({});
    const figures = insuranceFigures(rows);
    expect(rows).toHaveLength(40);
    expect(figures.totalHa).toBeCloseTo(1294.71, 2);
    expect(figures.insuredHa).toBeCloseTo(809.34, 2);
    expect(figures.uninsuredHa).toBeCloseTo(485.37, 2);
    expect(formatPercent(figures.insuredPercent)).toBe('62,5');
    expect(figures.insuredParcels).toBe(27);
    expect(figures.uninsuredParcels).toBe(13);
  });

  it('with Călărași, Lucernă and AgroProtect: 2 rows, 013 at "attention"', () => {
    const rows = rowsFor({ county: 'Călărași', crop: 'alfalfa', provider: 'AgroProtect (demo)' });
    expect(rows.map(({ number, status }) => [number, status])).toEqual([
      ['012', 'insured'],
      ['013', 'attention'],
    ]);
    const figures = insuranceFigures(rows);
    expect(figures.totalHa).toBeCloseTo(75.52, 2);
    expect(figures.insuredHa).toBeCloseTo(62.83, 2);
    expect(figures.uninsuredHa).toBeCloseTo(12.69, 2);
    expect(formatPercent(figures.insuredPercent)).toBe('83,2');
    expect(figures.insuredParcels).toBe(2);
    expect(figures.uninsuredParcels).toBe(0);
  });

  it('with provider Asigurări Câmpia: 12 rows, 3 with an expired policy, 9 insured, 3 uninsured', () => {
    const rows = rowsFor({ provider: 'Asigurări Câmpia (demo)' });
    expect(rows).toHaveLength(12);
    expect(rows.filter(({ policy }) => policy && policy.endsOn < TODAY)).toHaveLength(3);
    const figures = insuranceFigures(rows);
    expect(figures.insuredParcels).toBe(9);
    expect(figures.uninsuredParcels).toBe(3);
  });

  it('count a parcel whose policy starts tomorrow as uninsured, with 0 insured hectares', () => {
    const parcelId = 'parcel-001';
    const policies: InsurancePolicy[] = scoped.policies.map((policy) =>
      policy.parcelId === parcelId ? { ...policy, startsOn: '2026-06-02' } : policy,
    );
    const parcel = scoped.parcels.find(({ id }) => id === parcelId);
    if (!parcel) throw new Error('No parcel');
    const notStarted = summarizeParcel(parcel, { ...scoped, policies }, TODAY);
    const figures = insuranceFigures([notStarted]);
    expect(figures.insuredHa).toBe(0);
    expect(figures.uninsuredHa).toBe(notStarted.areaHa);
    expect(figures.insuredParcels).toBe(0);
    expect(figures.uninsuredParcels).toBe(1);
  });

  it.each<[string, Partial<CoverageFilters>, ClientFilter | null]>([
    ['no filter', {}, null],
    ['three filters', { county: 'Ialomița', crop: 'wheat', insurance: 'insured' }, null],
    [
      'a holding and a provider',
      { provider: 'Holda Asig (demo)' },
      { kind: 'holding', id: 'holding-01' },
    ],
    [
      'uninsured parcels of a farmer',
      { insurance: 'uninsured' },
      { kind: 'farmer', id: 'farmer-01' },
    ],
  ])('equal the sums of the table rows with %s', (_case, filters, client) => {
    const rows = rowsFor(filters, client);
    const figures = insuranceFigures(rows);
    expect(rows.length).toBeGreaterThan(0);
    expect(figures.totalHa).toBeCloseTo(sumOf(rows.map(({ areaHa }) => areaHa)), 9);
    expect(figures.insuredHa).toBeCloseTo(sumOf(rows.map(({ insuredAreaHa }) => insuredAreaHa)), 9);
    expect(figures.insuredParcels + figures.uninsuredParcels).toBe(rows.length);
  });

  it('are zero without parcels, and never NaN', () => {
    const figures = insuranceFigures([]);
    expect(figures).toEqual({
      totalHa: 0,
      insuredHa: 0,
      uninsuredHa: 0,
      insuredPercent: 0,
      insuredParcels: 0,
      uninsuredParcels: 0,
    });
    expect(formatPercent(figures.insuredPercent)).toBe('0,0');
  });

  it('have no rows for a company without parcels', () => {
    const company: Company = {
      id: 'company-new',
      name: 'Companie Test SRL',
      taxId: 'TEST-0001',
      county: 'Dolj',
      holdingId: null,
    };
    const withCompany = { ...scoped, companies: [...scoped.companies, company] };
    expect(filterParcels(withCompany, { kind: 'company', id: company.id })).toEqual([]);
  });
});

describe('the rows', () => {
  it('are one per parcel, in the order of the numbers', () => {
    const rows = insuranceRows([...summaries].reverse(), scoped.policies);
    expect(rows.map(({ number }) => number)).toEqual(
      summaries.map(({ number }) => number).sort((a, b) => a.localeCompare(b)),
    );
  });

  it('put "9" before "10"', () => {
    const [first, second] = summaries;
    if (!first || !second) throw new Error('No parcels');
    const rows = insuranceRows(
      [
        { ...first, number: '10' },
        { ...second, number: '9' },
      ],
      [],
    );
    expect(rows.map(({ number }) => number)).toEqual(['9', '10']);
  });

  it('with status "uninsured": 13 rows, 9 without a policy and 4 with an expired one', () => {
    const rows = rowsFor({}).filter(({ status }) => status === 'uninsured');
    expect(rows).toHaveLength(13);
    expect(rows.filter(({ policy }) => policy === null)).toHaveLength(9);
    expect(rows.filter(({ policy }) => policy !== null && policy.endsOn < TODAY)).toHaveLength(4);
  });

  it('carry the policy of the parcel', () => {
    const row = rowsFor({}).find(({ number }) => number === '001');
    expect(row?.policy).toEqual(scoped.policies.find(({ parcelId }) => parcelId === row?.id));
  });
});

describe('the filter lists', () => {
  it('hold each county, crop and provider of the parcels once', () => {
    const options = filterOptions(summaries, NO_COVERAGE_FILTERS);
    expect(options.counties).toEqual(['Călărași', 'Constanța', 'Ialomița', 'Ilfov', 'Teleorman']);
    expect(options.providers).toEqual([
      'AgroProtect (demo)',
      'Asigurări Câmpia (demo)',
      'Holda Asig (demo)',
    ]);
    expect(new Set(options.crops).size).toBe(options.crops.length);
    expect(options.crops).not.toContain(null);
  });

  it('hold the active values, also when no parcel has them', () => {
    const options = filterOptions(summaries, {
      ...NO_COVERAGE_FILTERS,
      county: 'Dolj',
      crop: 'fodder',
      provider: 'Alt asigurător',
    });
    expect(options.counties).toContain('Dolj');
    expect(options.crops).toContain('fodder');
    expect(options.providers).toContain('Alt asigurător');
  });
});

describe('the client lists', () => {
  const none: ShownClients = { holdingId: null, companyId: null, farmerId: null };

  it.each<[string, ClientFilter | null, ShownClients]>([
    ['nothing', null, none],
    ['a holding', { kind: 'holding', id: 'holding-01' }, { ...none, holdingId: 'holding-01' }],
    [
      'a company, with its holding',
      { kind: 'company', id: 'company-01' },
      { ...none, holdingId: 'holding-01', companyId: 'company-01' },
    ],
    [
      'an independent company',
      { kind: 'company', id: 'company-04' },
      { ...none, companyId: 'company-04' },
    ],
    ['a farmer', { kind: 'farmer', id: 'farmer-01' }, { ...none, farmerId: 'farmer-01' }],
    [
      'the owner of a chosen APIA code of a company',
      { kind: 'roIdentifier', id: 'ro-01' },
      { ...none, holdingId: 'holding-01', companyId: 'company-01' },
    ],
    [
      'the owner of a chosen APIA code of a farmer',
      { kind: 'roIdentifier', id: 'ro-06' },
      { ...none, farmerId: 'farmer-01' },
    ],
  ])('show %s', (_case, filter, expected) => {
    expect(shownClients(filter, scoped)).toEqual(expected);
  });

  it('narrow the companies to those of the shown holding', () => {
    const names = (holdingId: string | null) =>
      listedCompanies(scoped.companies, holdingId).map(({ name }) => name);
    expect(names('holding-01')).toEqual(['Agro Farm SRL (demo)', 'Green Fields SRL (demo)']);
    expect(names(null)).toHaveLength(4);
  });

  it.each<[string, Parameters<typeof chosenClient>, ClientFilter | null]>([
    ['a holding', ['holding', 'holding-01', none], { kind: 'holding', id: 'holding-01' }],
    ['a company', ['company', 'company-02', none], { kind: 'company', id: 'company-02' }],
    ['a farmer', ['farmer', 'farmer-01', none], { kind: 'farmer', id: 'farmer-01' }],
    [
      '"all" companies under a holding, which keeps the holding',
      ['company', null, { ...none, holdingId: 'holding-01', companyId: 'company-01' }],
      { kind: 'holding', id: 'holding-01' },
    ],
    [
      '"all" companies without a holding',
      ['company', null, { ...none, companyId: 'company-04' }],
      null,
    ],
    ['"all" holdings', ['holding', null, { ...none, holdingId: 'holding-01' }], null],
    ['"all" farmers', ['farmer', null, { ...none, farmerId: 'farmer-01' }], null],
  ])('choose %s', (_case, args, expected) => {
    expect(chosenClient(...args)).toEqual(expected);
  });
});
