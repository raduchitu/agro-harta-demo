import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import type { DemoData, InsurancePolicy } from '@/domain/types';
import { clientCounts } from '@/features/dashboard/dashboardTotals';
import { insuranceRows } from '@/features/insurance/insuranceFigures';
import { filterRows, listedProviders, type ParcelRow } from '@/features/map-explorer/parcelRows';
import {
  isInsured,
  matchesCoverageFilters,
  matchesSharedFilters,
  NO_COVERAGE_FILTERS,
  type CoverageFilters,
} from '@/lib/parcelFigures';
import type { ParcelSummary } from '@/store';
import { summarizeParcel } from '@/store/parcelSummary';
import { scopeData } from '@/store/scope';
import { NO_PARCEL_FILTERS } from '@/store/slices/ui';

const TODAY = '2026-06-01';
const TOMORROW = '2026-06-02';
const data = generateSeed({ referenceDate: TODAY });

const summariesOf = (given: DemoData): ParcelSummary[] =>
  given.parcels.map((parcel) => summarizeParcel(parcel, given, TODAY));
const summaries = summariesOf(data);

function summary(number: string, given: ParcelSummary[] = summaries): ParcelSummary {
  const found = given.find((candidate) => candidate.number === number);
  if (!found) throw new Error(`No parcel ${number}`);
  return found;
}

const numbersOf = (found: { number: string }[]) => found.map(({ number }) => number);
const totalHa = (found: ParcelSummary[]) => found.reduce((sum, { areaHa }) => sum + areaHa, 0);
const matching = (filters: Partial<CoverageFilters>) =>
  summaries.filter((candidate) =>
    matchesCoverageFilters(candidate, { ...NO_COVERAGE_FILTERS, ...filters }),
  );

/** As the parcel table makes them; the names do not matter to the filters. */
const toRow = (found: ParcelSummary): ParcelRow => ({ ...found, cropName: '', statusName: '' });

describe('an insured parcel', () => {
  it.each([
    ['a policy for all of it', '001', true],
    ['a policy for part of it, at "attention"', '004', true],
    ['no policy', '002', false],
    ['an expired policy', '009', false],
  ])('is insured with %s', (_case, number, insured) => {
    expect(isInsured(summary(number))).toBe(insured);
  });

  it('is uninsured with 0 insured hectares and "attention" while its policy has not started', () => {
    const parcelId = summary('001').id;
    const policies: InsurancePolicy[] = data.policies.map((policy) =>
      policy.parcelId === parcelId ? { ...policy, startsOn: TOMORROW } : policy,
    );
    const notStarted = summary('001', summariesOf({ ...data, policies }));
    expect(notStarted.insuredAreaHa).toBe(0);
    expect(notStarted.status).toBe('attention');
    expect(isInsured(notStarted)).toBe(false);
    expect(
      matchesCoverageFilters(notStarted, { ...NO_COVERAGE_FILTERS, insurance: 'uninsured' }),
    ).toBe(true);
  });
});

describe('the shared filters', () => {
  it.each<[string, Partial<CoverageFilters>, number]>([
    ['nothing', {}, 40],
    ['a county', { county: 'Ilfov' }, 5],
    ['a crop', { crop: 'alfalfa' }, 6],
    ['a provider', { provider: 'Asigurări Câmpia (demo)' }, 12],
  ])('match %s', (_case, filters, count) => {
    expect(matching(filters)).toHaveLength(count);
  });

  it('match a provider through an expired policy, and the parcel counts as uninsured', () => {
    const expired = summary('018');
    expect(expired.provider).toBe('Asigurări Câmpia (demo)');
    expect(
      matchesSharedFilters(expired, { ...NO_COVERAGE_FILTERS, provider: expired.provider }),
    ).toBe(true);
    expect(isInsured(expired)).toBe(false);
  });

  it('match no provider for a parcel without a policy', () => {
    const uninsured = summary('002');
    expect(uninsured.provider).toBeNull();
    for (const provider of new Set(summaries.map(({ provider: name }) => name))) {
      if (provider === null) continue;
      expect(matchesSharedFilters(uninsured, { ...NO_COVERAGE_FILTERS, provider })).toBe(false);
    }
  });

  it.each([
    ['insured', 27],
    ['uninsured', 13],
  ] as const)('with the %s filter keep %i parcels', (insurance, count) => {
    expect(matching({ insurance })).toHaveLength(count);
  });
});

describe('the three screens', () => {
  const values = <T>(pick: (found: ParcelSummary) => T): (T | null)[] => [
    null,
    ...new Set(summaries.map(pick)),
  ];

  it('give the same parcels for the same county, crop and provider', () => {
    const rows = summaries.map(toRow);
    let combinations = 0;
    for (const county of values(({ county: value }) => value)) {
      for (const crop of values(({ crop: value }) => value)) {
        for (const provider of values(({ provider: value }) => value)) {
          const shared = { county, crop, provider };
          const table = filterRows(rows, { ...NO_PARCEL_FILTERS, ...shared });
          const dashboard = matching(shared);
          const insurance = insuranceRows(matching(shared), data.policies);
          expect(numbersOf(table).sort()).toEqual(numbersOf(dashboard).sort());
          expect(numbersOf(insurance)).toEqual(numbersOf(dashboard).sort());
          combinations += 1;
        }
      }
    }
    expect(combinations).toBeGreaterThan(100);
  });

  it('leave the insurance filter to the insurance screen and the dashboard', () => {
    const rows = summaries.map(toRow);
    expect(filterRows(rows, { ...NO_PARCEL_FILTERS, insurance: 'uninsured' })).toHaveLength(40);
  });
});

describe('the dashboard with county Ilfov', () => {
  it('has 5 parcels and 197,98 ha, and counts the clients by the choice alone', () => {
    const admin = data.users.find(({ id }) => id === 'user-admin');
    if (!admin) throw new Error('No administrator');
    const ilfov = matching({ county: 'Ilfov' });
    expect(ilfov).toHaveLength(5);
    expect(totalHa(ilfov)).toBeCloseTo(197.98, 2);
    expect(clientCounts(scopeData(data, admin), null)).toEqual({
      holdings: 2,
      companies: 4,
      farmers: 3,
    });
  });
});

describe('providers in the filter list of the parcel table', () => {
  const rows = [
    toRow({ ...summary('001'), provider: 'B' }),
    toRow({ ...summary('002'), provider: null }),
    toRow({ ...summary('003'), provider: 'A' }),
    toRow({ ...summary('004'), provider: 'B' }),
  ];

  it('are the providers of the rows, each once', () => {
    expect(listedProviders(rows, null)).toEqual(['B', 'A']);
  });

  it('include the active provider, also when no row has it', () => {
    expect(listedProviders(rows, 'C')).toEqual(['B', 'A', 'C']);
    expect(listedProviders(rows, 'A')).toEqual(['B', 'A']);
  });
});
