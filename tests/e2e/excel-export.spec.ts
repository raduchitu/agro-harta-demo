/** Story 5.3: the Excel export of the parcel table and the insurance table. */
import { readFile } from 'node:fs/promises';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { read, utils } from 'xlsx';
import { today } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import { emptyState, filter, insuranceRows, openInsurance, rowNumbers } from './support/insurance';
import {
  client,
  expectRows,
  openMap,
  panel,
  stubTiles,
  switchAccount,
  table,
  tableFilter,
  tableRow,
  tableRows,
} from './support/map';

const ACTION = 'Exportă în Excel';
const HEADERS = [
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
  'NR_PARC',
  'COD_RO',
  'BLOC_FIZ',
  'JUDET',
  'LOCALIT',
  'SUPRAF_HA',
];
const ALL_NUMBERS = Array.from({ length: 40 }, (_, index) => String(index + 1).padStart(3, '0'));
const FARMER_NUMBERS = ['019', '020', '024', '025'];
const COMPANY = 'Agro Farm SRL (demo)';
const OTHER_COMPANY = 'Terra Dobrogea SRL (demo)';
const PROVIDER = 'Asigurări Câmpia (demo)';
/** Zero-based columns and rows of the file. */
const OWNER = 1;
const FIRST_ROW = 2;

const tableExport = (page: Page) =>
  panel(page, 'Tabel parcele').getByRole('button', { name: ACTION, exact: true });
const insuranceExport = (page: Page) =>
  page.getByRole('main').getByRole('button', { name: ACTION, exact: true });
const areaHeader = (page: Page) => table(page).getByRole('columnheader', { name: 'Suprafață' });
const tableNumbers = (page: Page) => tableRows(page).getByRole('button').allTextContents();

/** The file of a click on the button: its name, its label, its headers and its rows. */
async function exported(page: Page, button: Locator) {
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
  const workbook = read(await readFile(await download.path()));
  const sheet = Object.values(workbook.Sheets)[0];
  if (!sheet) throw new Error('No sheet');
  const lines = utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: null });
  return {
    fileName: download.suggestedFilename(),
    label: lines[0]?.[0],
    headers: lines[1],
    rows: lines.slice(FIRST_ROW),
    numbers: lines.slice(FIRST_ROW).map(([number]) => number),
  };
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
  await page.goto('/');
});

test('the parcel table exports its 40 rows under the label and 23 headers', async ({ page }) => {
  await openMap(page);
  const file = await exported(page, tableExport(page));
  expect(file.fileName).toBe(`parcele-demo-${today()}.xlsx`);
  expect(file.label).toBe(`Date demonstrative — exportat la ${formatDate(today())}`);
  expect(file.headers).toEqual(HEADERS);
  expect(file.numbers).toEqual(ALL_NUMBERS);
});

test('the parcel table exports in its sort order: Ilfov by hectares, descending', async ({
  page,
}) => {
  await openMap(page);
  await tableFilter(page, 'Județ').selectOption('Ilfov');
  await areaHeader(page).getByRole('button').click();
  await areaHeader(page).getByRole('button').click();
  await expect(areaHeader(page)).toHaveAttribute('aria-sort', 'descending');
  const file = await exported(page, tableExport(page));
  expect(file.numbers).toEqual(['005', '004', '003', '002', '001']);
  expect(file.fileName).toBe(`parcele-demo-${today()}.xlsx`);
});

test('the export button of an empty parcel table is disabled', async ({ page }) => {
  await openMap(page);
  await client(page, OTHER_COMPANY).click();
  await tableFilter(page, 'Județ').selectOption('Ilfov');
  await expect(tableRows(page)).toHaveCount(0);
  await expect(tableExport(page)).toBeDisabled();
});

test('the insurance table exports its rows in its order, with the same columns', async ({
  page,
}) => {
  await openInsurance(page);
  await filter(page, 'Asigurător').selectOption(PROVIDER);
  await expect(insuranceRows(page)).toHaveCount(12);
  const file = await exported(page, insuranceExport(page));
  expect(file.fileName).toBe(`parcele-demo-${today()}.xlsx`);
  expect(file.label).toBe(`Date demonstrative — exportat la ${formatDate(today())}`);
  expect(file.headers).toEqual(HEADERS);
  expect(file.numbers).toEqual(await rowNumbers(page));
});

test('the insurance screen shows no export button when no parcel matches', async ({ page }) => {
  await openInsurance(page);
  await filter(page, 'Companie').selectOption(OTHER_COMPANY);
  await filter(page, 'Județ').selectOption('Ilfov');
  await expect(emptyState(page)).toBeVisible();
  await expect(insuranceExport(page)).toHaveCount(0);
});

test('the farmer exports his 4 parcels from both tables', async ({ page }) => {
  await openMap(page);
  await switchAccount(page, 'user-farmer');
  await expectRows(page, FARMER_NUMBERS);
  expect((await exported(page, tableExport(page))).numbers).toEqual(FARMER_NUMBERS);

  await openInsurance(page);
  await expect(insuranceRows(page)).toHaveCount(4);
  expect((await exported(page, insuranceExport(page))).numbers).toEqual(FARMER_NUMBERS);
});

test('the company user exports the 10 parcels of the company from both tables', async ({
  page,
}) => {
  await openMap(page);
  await switchAccount(page, 'user-company');
  await expect(tableRows(page)).toHaveCount(10);
  const fromTable = await exported(page, tableExport(page));
  expect(fromTable.rows).toHaveLength(10);
  expect(fromTable.rows.map((row) => row[OWNER])).toEqual(Array(10).fill(COMPANY));

  await openInsurance(page);
  await expect(insuranceRows(page)).toHaveCount(10);
  const fromInsurance = await exported(page, insuranceExport(page));
  expect(fromInsurance.numbers).toEqual(fromTable.numbers);
  expect(fromInsurance.rows.map((row) => row[OWNER])).toEqual(Array(10).fill(COMPANY));
});

test('an export keeps the rows, sort, filters and selection of the parcel table', async ({
  page,
}) => {
  await openMap(page);
  await tableFilter(page, 'Județ').selectOption('Ialomița');
  await areaHeader(page).getByRole('button').click();
  await tableRow(page, '019').getByRole('button').click();
  await expect(tableRow(page, '019')).toHaveAttribute('aria-current', 'true');
  const before = await tableNumbers(page);
  expect(before).toHaveLength(10);

  const file = await exported(page, tableExport(page));
  expect(file.numbers).toEqual(before);
  expect(await tableNumbers(page)).toEqual(before);
  await expect(areaHeader(page)).toHaveAttribute('aria-sort', 'ascending');
  await expect(tableFilter(page, 'Județ')).toHaveValue('Ialomița');
  await expect(table(page).locator('tr[aria-current="true"]')).toHaveCount(1);
  await expect(tableRow(page, '019')).toHaveAttribute('aria-current', 'true');
});

test('an export keeps the rows and filters of the insurance screen', async ({ page }) => {
  await openInsurance(page);
  await filter(page, 'Asigurător').selectOption(PROVIDER);
  const before = await rowNumbers(page);
  await exported(page, insuranceExport(page));
  await expect(page).toHaveURL(/\/asigurari$/);
  await expect(filter(page, 'Asigurător')).toHaveValue(PROVIDER);
  expect(await rowNumbers(page)).toEqual(before);
});
