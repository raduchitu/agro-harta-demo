/** Story 5.3: the cells of the Excel export, read back from the written workbook. */
import { describe, expect, it } from 'vitest';
import { read, SSF, utils, write, type CellObject, type WorkSheet } from 'xlsx';
import '@/app/i18n';
import { generateSeed } from '@/data/generateSeed';
import type { AttributeValue, InsurancePolicy, Parcel } from '@/domain/types';
import { insuranceRows } from '@/features/insurance/insuranceFigures';
import { compareRows, type ParcelRow } from '@/features/map-explorer/parcelRows';
import { exportSheet, type ExportData } from '@/lib/export';
import { matchesCoverageFilters, NO_COVERAGE_FILTERS } from '@/lib/parcelFigures';
import type { ParcelSummary } from '@/store';
import { summarizeParcel } from '@/store/parcelSummary';
import { scopeData } from '@/store/scope';

const TODAY = '2026-06-01';
const data = generateSeed({ referenceDate: TODAY });
const admin = data.users.find(({ id }) => id === 'user-admin');
if (!admin) throw new Error('No administrator');
const scoped = scopeData(data, admin);
const summaries: ParcelSummary[] = scoped.parcels.map((parcel) =>
  summarizeParcel(parcel, scoped, TODAY),
);

const TABLE_HEADERS = [
  'Număr',
  'Proprietar',
  'Cod APIA (RO)',
  'Județ',
  'Localitate',
  'Suprafață (ha)',
  'Cultură',
  'Asigurare',
  'Număr poliță',
  'Asigurător',
  'Produs',
  'Suprafață asigurată (ha)',
  'Cultură asigurată',
  'Sumă asigurată (RON)',
  'Data de început',
  'Data de sfârșit',
  'Valabilitate',
];
const DEMO_ATTRIBUTES = ['NR_PARC', 'COD_RO', 'BLOC_FIZ', 'JUDET', 'LOCALIT', 'SUPRAF_HA'];
/** Zero-based columns of the file. */
const AREA = 5;
const CROP = 6;
const POLICY = 8;
const START = 14;
const END = 15;
const TERM = 16;
const FIRST_ATTRIBUTE = 17;
/** Zero-based rows of the file: the label, the headers, then the parcels. */
const LABEL_ROW = 0;
const HEADER_ROW = 1;
const FIRST_ROW = 2;

/** Writes the cells to an .xlsx file as the download does, and reads the sheet back. */
function writtenSheet(rows: ParcelSummary[], from: ExportData = scoped): WorkSheet {
  const workbook = utils.book_new();
  utils.book_append_sheet(workbook, utils.aoa_to_sheet(exportSheet(rows, from, TODAY)));
  const file: unknown = write(workbook, { type: 'buffer', bookType: 'xlsx' });
  const sheet = Object.values(read(file, { cellNF: true }).Sheets)[0];
  if (!sheet) throw new Error('No sheet');
  return sheet;
}

const cell = (sheet: WorkSheet, row: number, column: number): CellObject | undefined =>
  sheet[utils.encode_cell({ r: row, c: column })] as CellObject | undefined;
const columnCount = (sheet: WorkSheet) => utils.decode_range(sheet['!ref'] ?? 'A1').e.c + 1;
/** The values of the sheet, `null` for an empty cell. */
const values = (sheet: WorkSheet) =>
  utils.sheet_to_json<(string | number | Date | null)[]>(sheet, { header: 1, defval: null });
const numbersOf = (sheet: WorkSheet) =>
  values(sheet)
    .slice(FIRST_ROW)
    .map(([number]) => number);
const textsOf = (sheet: WorkSheet, column: number) =>
  values(sheet)
    .slice(FIRST_ROW)
    .map((line) => line[column]);

const summaryOf = (number: string) => {
  const found = summaries.find((summary) => summary.number === number);
  if (!found) throw new Error(`No parcel ${number}`);
  return found;
};

/** Parcel 001 with other imported attributes and other policy dates. */
function withParcel001(
  attributes: Record<string, AttributeValue>,
  policy?: Partial<InsurancePolicy>,
) {
  const { id } = summaryOf('001');
  return {
    parcels: scoped.parcels.map((parcel): Parcel =>
      parcel.id === id ? { ...parcel, originalAttributes: attributes } : parcel,
    ),
    policies: scoped.policies.map((found) =>
      found.parcelId === id ? { ...found, ...policy } : found,
    ),
  };
}

describe('the parcel table without a filter', () => {
  const sheet = writtenSheet(summaries);

  it('has the label, the headers and 40 rows from 001 to 040', () => {
    expect(cell(sheet, LABEL_ROW, 0)?.v).toBe('Date demonstrative — exportat la 01.06.2026');
    expect(values(sheet)[HEADER_ROW]).toEqual([...TABLE_HEADERS, ...DEMO_ATTRIBUTES]);
    expect(columnCount(sheet)).toBe(23);
    expect(numbersOf(sheet)).toEqual(
      Array.from({ length: 40 }, (_, index) => String(index + 1).padStart(3, '0')),
    );
  });

  it('writes the row of parcel 001 with its policy', () => {
    const line = values(sheet)[FIRST_ROW];
    expect(line?.slice(0, FIRST_ATTRIBUTE)).toEqual([
      '001',
      'Maria Ionescu (demo)',
      'RO900000007',
      'Ilfov',
      expect.any(String),
      30.9,
      'Porumb',
      'Asigurată',
      'DEMO-00001',
      'Asigurări Câmpia (demo)',
      'Secetă și îngheț',
      30.9,
      'Porumb',
      184537,
      // Date cells, read back as dates.
      expect.any(Date),
      expect.any(Date),
      'Activă',
    ]);
    expect(cell(sheet, FIRST_ROW, START)?.w).toBe('18.12.2025');
    expect(cell(sheet, FIRST_ROW, END)?.w).toBe('18.12.2026');
  });

  it('counts 23 active, 4 ending soon, 4 expired and 9 without a policy', () => {
    const terms = textsOf(sheet, TERM);
    const count = (term: string | null) => terms.filter((value) => value === term).length;
    expect(count('Activă')).toBe(23);
    expect(count('Activă, expiră în cel mult 30 de zile')).toBe(4);
    expect(count('Expirată')).toBe(4);
    expect(count(null)).toBe(9);
    // Without a policy, every policy cell is empty too.
    for (const line of values(sheet).slice(FIRST_ROW)) {
      if (line[TERM] === null) expect(line.slice(POLICY, TERM)).toEqual(Array(8).fill(null));
    }
  });

  it('writes hectares as numbers rounded to two decimals, which sum to 1294,70', () => {
    const areas = textsOf(sheet, AREA);
    expect(areas.every((area) => typeof area === 'number')).toBe(true);
    for (const area of areas) expect(Number((area as number).toFixed(2))).toBe(area);
    const sum = areas.reduce<number>((total, area) => total + (area as number), 0);
    expect(sum).toBeCloseTo(1294.7, 6);
    expect(cell(sheet, FIRST_ROW, AREA)?.z).toBe('0.00');
  });

  it('writes the policy dates as date cells that sort by date', () => {
    for (const column of [START, END]) {
      const dated = values(sheet)
        .slice(FIRST_ROW)
        .map((_, index) => cell(sheet, FIRST_ROW + index, column))
        .filter((found) => found !== undefined);
      expect(dated).toHaveLength(31);
      for (const found of dated) {
        expect(found.t).toBe('n');
        expect(SSF.is_date(String(found.z))).toBe(true);
        // The day number orders as the day itself.
        const [day, month, year] = String(found.w).split('.');
        expect(Date.UTC(Number(year), Number(month) - 1, Number(day)) / 86_400_000 + 25_569).toBe(
          found.v,
        );
      }
    }
  });
});

describe('the order of the rows', () => {
  it('follows the parcel table: Ilfov by hectares, descending', () => {
    const rows = summaries
      .filter(({ county }) => county === 'Ilfov')
      .map((summary): ParcelRow => ({ ...summary, cropName: '', statusName: '' }))
      .sort((a, b) => compareRows(b, a, 'areaHa'));
    expect(numbersOf(writtenSheet(rows))).toEqual(['005', '004', '003', '002', '001']);
  });

  it('follows the insurance table, with the same columns as the parcel table', () => {
    const rows = insuranceRows(
      summaries.filter((summary) =>
        matchesCoverageFilters(summary, {
          ...NO_COVERAGE_FILTERS,
          provider: 'Asigurări Câmpia (demo)',
        }),
      ),
      scoped.policies,
    );
    const sheet = writtenSheet(rows);
    expect(numbersOf(sheet)).toEqual(rows.map(({ number }) => number));
    expect(numbersOf(sheet)).toHaveLength(12);
    expect(values(sheet)[HEADER_ROW]).toEqual(values(writtenSheet(summaries))[HEADER_ROW]);
  });
});

describe('the attribute columns', () => {
  it('has one column per name in order of first appearance, empty where a row has none', () => {
    const [first, second] = scoped.parcels;
    if (!first || !second) throw new Error('No parcels');
    const from: ExportData = {
      parcels: [
        { ...first, originalAttributes: { NR_PARC: '1', SUPRAF_HA: 2 } },
        { ...second, originalAttributes: { NR_PARC: '2', sown_on: '2026-03-15', CULT: 'grâu' } },
      ],
      policies: [],
    };
    const rows = [summaries[0], summaries[1]].filter((summary) => summary !== undefined);
    const sheet = writtenSheet(rows, from);
    expect(values(sheet)[HEADER_ROW]?.slice(FIRST_ATTRIBUTE)).toEqual([
      'NR_PARC',
      'SUPRAF_HA',
      'sown_on',
      'CULT',
    ]);
    expect(values(sheet)[FIRST_ROW]?.slice(FIRST_ATTRIBUTE)).toEqual(['1', 2, null, null]);
    expect(values(sheet)[FIRST_ROW + 1]?.slice(FIRST_ATTRIBUTE)).toEqual([
      '2',
      null,
      expect.any(Date),
      'grâu',
    ]);
  });

  it('has no attribute column when the rows have no imported attribute', () => {
    const sheet = writtenSheet([summaryOf('001')], withParcel001({}));
    expect(columnCount(sheet)).toBe(17);
    expect(values(sheet)[HEADER_ROW]).toEqual(TABLE_HEADERS);
  });
});

describe('the imported values', () => {
  const attributeCells = (attributes: Record<string, AttributeValue>) => {
    const sheet = writtenSheet([summaryOf('001')], withParcel001(attributes));
    return Object.keys(attributes).map((_, index) =>
      cell(sheet, FIRST_ROW, FIRST_ATTRIBUTE + index),
    );
  };

  it('writes a real day as a date cell, and other date-like texts as text', () => {
    const [real, notADay, romanian] = attributeCells({
      A: '2026-03-15',
      B: '2026-02-31',
      C: '15.03.2026',
    });
    expect(real).toMatchObject({ t: 'n', w: '15.03.2026' });
    expect(SSF.is_date(String(real?.z))).toBe(true);
    expect(notADay).toMatchObject({ t: 's', v: '2026-02-31' });
    expect(romanian).toMatchObject({ t: 's', v: '15.03.2026' });
  });

  it('writes an imported number as stored', () => {
    const [area, precise] = attributeCells({ SUPRAF_HA: 30.9, EXACT: 1.23456 });
    expect(area).toMatchObject({ t: 'n', v: 30.9 });
    expect(precise).toMatchObject({ t: 'n', v: 1.23456 });
  });

  it('writes true and false as "Da" and "Nu", and null and empty text as empty cells', () => {
    expect(attributeCells({ A: true, B: false, C: null, D: '' })).toEqual([
      expect.objectContaining({ t: 's', v: 'Da' }),
      expect.objectContaining({ t: 's', v: 'Nu' }),
      undefined,
      undefined,
    ]);
  });

  it.each(['=1+1', '+40', '-5', '@x'])('writes %s as text, not as a formula', (value) => {
    const [found] = attributeCells({ A: value });
    expect(found).toMatchObject({ t: 's', v: value });
    expect(found?.f).toBeUndefined();
  });
});

describe('the validity', () => {
  it('reads "Neîncepută" for a policy that starts after today, with its policy cells', () => {
    const sheet = writtenSheet(
      [summaryOf('001')],
      withParcel001({}, { startsOn: '2026-07-01', endsOn: '2027-06-30' }),
    );
    expect(cell(sheet, FIRST_ROW, TERM)?.v).toBe('Neîncepută');
    expect(values(sheet)[FIRST_ROW]?.slice(POLICY, TERM)).not.toContain(null);
    expect(cell(sheet, FIRST_ROW, START)?.w).toBe('01.07.2026');
  });

  it('leaves the crop cell empty for a parcel without a crop', () => {
    const sheet = writtenSheet([{ ...summaryOf('001'), crop: null }]);
    expect(cell(sheet, FIRST_ROW, CROP)).toBeUndefined();
  });
});
