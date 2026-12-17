import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import type { CropType } from '@/domain/types';
import {
  clientBars,
  cropBars,
  type DistributionBar,
} from '@/features/insurance/coverageDistribution';
import { formatHectares } from '@/lib/format';
import common from '@/lib/locale.ro';
import {
  coverageFigures,
  matchesCoverageFilters,
  NO_COVERAGE_FILTERS,
  type CoverageFilters,
} from '@/lib/parcelFigures';
import type { ClientFilter, ParcelSummary } from '@/store';
import { summarizeParcel } from '@/store/parcelSummary';
import { filterParcels, scopeData } from '@/store/scope';

const TODAY = '2026-06-01';
const NO_CROP = 'Fără cultură';
const data = generateSeed({ referenceDate: TODAY });
const admin = data.users.find(({ id }) => id === 'user-admin');
if (!admin) throw new Error('No administrator');
const scoped = scopeData(data, admin);
const summaries: ParcelSummary[] = scoped.parcels.map((parcel) =>
  summarizeParcel(parcel, scoped, TODAY),
);

/** The parcels of the insurance screen under a client choice and filters. */
function rowsFor(filters: Partial<CoverageFilters>, client: ClientFilter | null = null) {
  const clientIds = new Set(filterParcels(scoped, client).map(({ id }) => id));
  return summaries.filter(
    (summary) =>
      clientIds.has(summary.id) &&
      matchesCoverageFilters(summary, { ...NO_COVERAGE_FILTERS, ...filters }),
  );
}

const cropName = (crop: CropType) => common.crop[crop];
const crops = (rows: ParcelSummary[]) => cropBars(rows, cropName, NO_CROP);

/** A bar as the screen shows it: name, insured and uninsured hectares. */
const shown = ({ name, insuredHa, uninsuredHa }: DistributionBar<unknown>) =>
  [name, formatHectares(insuredHa), formatHectares(uninsuredHa)] as const;

const sumOf = (bars: DistributionBar<unknown>[]) => ({
  insuredHa: bars.reduce((sum, { insuredHa }) => sum + insuredHa, 0),
  uninsuredHa: bars.reduce((sum, { uninsuredHa }) => sum + uninsuredHa, 0),
});

/** A parcel of the demo data with other values. */
function summary(changes: Partial<ParcelSummary>): ParcelSummary {
  const [first] = summaries;
  if (!first) throw new Error('No parcels');
  return { ...first, ...changes };
}

describe('the client chart', () => {
  it('without a filter: 7 bars, Agro Farm first and Vasile Dumitru last, no holding', () => {
    const bars = clientBars(rowsFor({}), scoped);
    expect(bars).toHaveLength(7);
    expect(shown(bars[0] as DistributionBar<unknown>)).toEqual([
      'Agro Farm SRL (demo)',
      '185,10',
      '93,01',
    ]);
    expect(shown(bars.at(-1) as DistributionBar<unknown>)).toEqual([
      'Vasile Dumitru (demo)',
      '18,41',
      '18,67',
    ]);
    expect(bars.every(({ value }) => value.kind === 'company' || value.kind === 'farmer')).toBe(
      true,
    );
    const holdingNames = scoped.holdings.map(({ name }) => name);
    expect(bars.filter(({ name }) => holdingNames.includes(name))).toEqual([]);
  });

  it('lists the bars by total hectares, largest first', () => {
    const totals = clientBars(rowsFor({}), scoped).map(
      ({ insuredHa, uninsuredHa }) => insuredHa + uninsuredHa,
    );
    expect(totals).toEqual([...totals].sort((a, b) => b - a));
  });

  it('for a chosen APIA code: one bar, its owner', () => {
    const bars = clientBars(rowsFor({}, { kind: 'roIdentifier', id: 'ro-01' }), scoped);
    expect(bars.map(({ value, name }) => [value, name])).toEqual([
      [{ kind: 'company', id: 'company-01' }, 'Agro Farm SRL (demo)'],
    ]);
  });

  it('gives two farmers with one name a bar each', () => {
    const [ro1, ro2] = scoped.roIdentifiers;
    const [p1, p2] = scoped.parcels;
    if (!ro1 || !ro2 || !p1 || !p2) throw new Error('No data');
    const owners = {
      parcels: [
        { ...p1, roIdentifierId: ro1.id },
        { ...p2, roIdentifierId: ro2.id },
      ],
      roIdentifiers: [
        { ...ro1, owner: { kind: 'farmer' as const, id: 'farmer-a' } },
        { ...ro2, owner: { kind: 'farmer' as const, id: 'farmer-b' } },
      ],
    };
    const rows = [
      summary({ id: p1.id, owner: 'Ion Ion' }),
      summary({ id: p2.id, owner: 'Ion Ion' }),
    ];
    const ids = clientBars(rows, owners).map(({ value }) => value.id);
    expect(ids.sort()).toEqual(['farmer-a', 'farmer-b']);
  });

  it('leaves out a parcel without an owner in the given data', () => {
    expect(clientBars([summary({ id: 'parcel-unknown' })], scoped)).toEqual([]);
  });
});

describe('the crop chart', () => {
  it('without a filter: 7 bars, Grâu first and Floarea-soarelui last', () => {
    const bars = crops(rowsFor({}));
    expect(bars).toHaveLength(7);
    expect(shown(bars[0] as DistributionBar<unknown>)).toEqual(['Grâu', '246,96', '32,57']);
    expect(shown(bars.at(-1) as DistributionBar<unknown>)).toEqual([
      'Floarea-soarelui',
      '69,88',
      '18,68',
    ]);
  });

  it('for Agro Farm SRL: Rapiță before Soia, with equal hectares', () => {
    const bars = crops(rowsFor({}, { kind: 'company', id: 'company-01' })).map(shown);
    const rapeseed = bars.findIndex(([name]) => name === 'Rapiță');
    const soybean = bars.findIndex(([name]) => name === 'Soia');
    expect(bars[rapeseed]).toEqual(['Rapiță', '0,00', '64,67']);
    expect(bars[soybean]).toEqual(['Soia', '64,67', '0,00']);
    expect(soybean).toBe(rapeseed + 1);
  });

  it('lists the parcels without a crop last, under "Fără cultură"', () => {
    const rows = rowsFor({}).map((row, index) => (index === 0 ? { ...row, crop: null } : row));
    const bars = crops(rows);
    expect(bars).toHaveLength(8);
    expect(bars.at(-1)?.value).toBeNull();
    expect(bars.at(-1)?.name).toBe(NO_CROP);
    expect(bars.filter(({ value }) => value === null)).toHaveLength(1);
  });

  it('lists "Fără cultură" last, also when it has the most hectares', () => {
    const rows = [
      summary({ id: 'a', crop: null, areaHa: 500, insuredAreaHa: 0 }),
      summary({ id: 'b', crop: 'wheat', areaHa: 1, insuredAreaHa: 0 }),
    ];
    expect(crops(rows).map(({ name }) => name)).toEqual(['Grâu', NO_CROP]);
  });
});

describe('both charts', () => {
  it.each<[string, Partial<CoverageFilters>]>([
    ['no filter', {}],
    ['Călărași', { county: 'Călărași' }],
    ['Călărași and Lucernă', { county: 'Călărași', crop: 'alfalfa' }],
    [
      'Călărași, Lucernă and AgroProtect',
      { county: 'Călărași', crop: 'alfalfa', provider: 'AgroProtect (demo)' },
    ],
  ])('add up to the insured and uninsured figures with %s', (_case, filters) => {
    const rows = rowsFor(filters);
    const figures = coverageFigures(rows);
    expect(rows.length).toBeGreaterThan(0);
    for (const bars of [clientBars(rows, scoped), crops(rows)]) {
      const sums = sumOf(bars);
      expect(sums.insuredHa).toBeCloseTo(figures.insuredHa, 9);
      expect(sums.uninsuredHa).toBeCloseTo(figures.uninsuredHa, 9);
    }
  });

  it('add a parcel at "attention", insured in part, to both colours', () => {
    const row = summary({ status: 'attention', areaHa: 10, insuredAreaHa: 4, crop: 'wheat' });
    expect(crops([row]).map(shown)).toEqual([['Grâu', '4,00', '6,00']]);
  });

  it('list equal hectares as shown by name', () => {
    const rows = [
      summary({ id: 'a', crop: 'wheat', areaHa: 10.004, insuredAreaHa: 0 }),
      summary({ id: 'b', crop: 'corn', areaHa: 10.001, insuredAreaHa: 0 }),
    ];
    // Grâu has more hectares, but both read 10,00.
    expect(crops(rows).map(({ name }) => name)).toEqual(['Grâu', 'Porumb']);
    // Porumb comes first and has more hectares, but both read 10,00.
    const cornFirst = [
      summary({ id: 'b', crop: 'corn', areaHa: 10.004, insuredAreaHa: 0 }),
      summary({ id: 'a', crop: 'wheat', areaHa: 10.001, insuredAreaHa: 0 }),
    ];
    expect(crops(cornFirst).map(({ name }) => name)).toEqual(['Grâu', 'Porumb']);
  });
});
