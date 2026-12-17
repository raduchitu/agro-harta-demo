import { describe, expect, it } from 'vitest';
import {
  compareRows,
  filterRows,
  listedCrops,
  type ParcelColumn,
  type ParcelRow,
} from '@/features/map-explorer/parcelRows';
import type { ParcelFilters } from '@/store';

const NO_FILTERS: ParcelFilters = {
  search: '',
  county: null,
  crop: null,
  provider: null,
  status: null,
  insurance: null,
};

const row = (values: Partial<ParcelRow>): ParcelRow => ({
  id: values.number ?? 'parcel',
  number: '1',
  owner: 'Agro Farm SRL (demo)',
  roCode: 'RO900000001',
  county: 'Ialomița',
  locality: 'Amara',
  areaHa: 10,
  insuredAreaHa: 10,
  crop: 'wheat',
  cropName: 'Grâu',
  status: 'insured',
  statusName: 'Asigurată',
  provider: 'AgroProtect (demo)',
  ...values,
});

describe('row filters', () => {
  const rows = [
    row({ number: '001', county: 'Călărași', locality: 'Ștefan Vodă' }),
    row({ number: '002', owner: 'Maria Ionescu (demo)', roCode: 'RO900000007', crop: 'corn' }),
    row({ number: '003', status: 'attention' }),
    row({ number: '004', crop: null, cropName: '–' }),
  ];

  it.each<[string, Partial<ParcelFilters>, string[]]>([
    ['nothing', {}, ['001', '002', '003', '004']],
    ['spaces only', { search: '  ' }, ['001', '002', '003', '004']],
    ['part of a number or an RO identifier', { search: '001' }, ['001', '003', '004']],
    ['an owner', { search: 'ionescu' }, ['002']],
    ['a locality without its diacritics and case', { search: 'STEFAN voda' }, ['001']],
    ['a locality with cedillas instead of commas', { search: 'ştefan' }, ['001']],
    ['a county, which has its own filter', { search: 'calarasi' }, []],
    ['a typo', { search: 'Amaro' }, []],
    ['a county filter', { county: 'Călărași' }, ['001']],
    ['a crop filter, which hides a parcel without a crop', { crop: 'wheat' }, ['001', '003']],
    ['a status filter', { status: 'attention' }, ['003']],
    ['a search and filters together', { search: 'amara', crop: 'wheat' }, ['003']],
  ])('for %s', (_case, filters, expected) => {
    const found = filterRows(rows, { ...NO_FILTERS, ...filters });
    expect(found.map(({ number }) => number)).toEqual(expected);
  });
});

describe('row order', () => {
  it.each<[ParcelColumn, (string | number)[]]>([
    ['number', ['9', '10', '100']],
    ['owner', ['Agro', 'Ion', 'Îngeri', 'Vasile']],
    ['roCode', ['RO900000001', 'RO900000002', 'RO900000010']],
    ['county', ['Calafat', 'Călărași', 'Constanța']],
    ['locality', ['Slobozia', 'Suceava', 'Ștefan Vodă', 'Tulcea', 'Țăndărei', 'Videle']],
    ['areaHa', [9.5, 10, 100.25]],
    ['cropName', ['–', 'Floarea-soarelui', 'Grâu', 'Rapiță']],
    ['statusName', ['Asigurată', 'Neasigurată', 'Necesită atenție']],
  ])('by %s is ascending', (column, expected) => {
    const rows = expected.map((value) => row({ [column]: value })).reverse();
    const ascending = rows.toSorted((a, b) => compareRows(a, b, column));
    expect(ascending.map((sorted) => sorted[column])).toEqual(expected);
    const descending = rows.toSorted((a, b) => -compareRows(a, b, column));
    expect(descending.map((sorted) => sorted[column])).toEqual(expected.toReversed());
  });
});

describe('crops in the filter list', () => {
  const rows = [
    row({ crop: 'wheat' }),
    row({ crop: 'sunflower' }),
    row({ crop: 'wheat' }),
    row({ crop: null }),
  ];

  it('are the crops of the rows, each once', () => {
    expect(listedCrops(rows, null)).toEqual(['wheat', 'sunflower']);
  });

  it('include the active crop, also when no row has it', () => {
    expect(listedCrops(rows, 'corn')).toEqual(['wheat', 'sunflower', 'corn']);
  });

  it('do not repeat an active crop that a row has', () => {
    expect(listedCrops(rows, 'wheat')).toEqual(['wheat', 'sunflower']);
  });
});
