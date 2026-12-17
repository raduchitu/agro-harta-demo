/** Story 5.2: the filters, figures and table of the insurance screen. */
import { expect, test, type Page } from '@playwright/test';
import { today } from '@/lib/dates';
import { addCompany, NEW_COMPANY } from './support/apiaCode';
import { openScreen } from './support/clients';
import {
  clearFilters,
  emptyState,
  expectFigures,
  filter,
  insuranceRows,
  insuranceTable,
  openInsurance,
  rowCells,
  rowNumbers,
} from './support/insurance';
import { client, stubTiles, switchAccount } from './support/map';

const TODAY = today();
const HOLDING = 'Agro Group Câmpia (demo)';
const COMPANY = 'Agro Farm SRL (demo)';
const ALL_FIGURES = ['1.294,71 ha', '809,34 ha', '485,37 ha', '62,5 %', '27', '13'];
const USERS = ['user-admin', 'user-company', 'user-farmer'] as const;
const FILTERS = [
  'Holding',
  'Companie',
  'Fermier',
  'Județ',
  'Cultură',
  'Asigurare',
  'Asigurător',
] as const;

/** Columns of the table. */
const STATUS = 5;
const POLICY_NUMBER = 6;
const PROVIDER = 7;
const POLICY_CELLS = [6, 7, 8, 9, 10, 11, 12, 13];
const END_DATE = 13;

/** Figures, in the order of the screen. */
const TOTAL_AREA = 0;
const INSURED_SHARE = 3;
const INSURED_PARCELS = 4;
const UNINSURED_PARCELS = 5;
const figure = (page: Page, index: number) =>
  page.getByRole('main').getByRole('definition').nth(index);

/** `15.03.2026` as `2026-03-15`. */
const isoDate = (shown: string | null) => (shown ?? '').split('.').reverse().join('-');

const options = (page: Page, name: string) => filter(page, name).getByRole('option');

/** The client selected in the client tree of the map, or none. */
async function expectTreeChoice(page: Page, name: string | null) {
  await openScreen(page, 'Hartă');
  const tree = page.getByRole('list', { name: 'Ierarhie clienți' });
  if (name) await expect(client(page, name)).toHaveAttribute('aria-current', 'true');
  else await expect(tree.locator('[aria-current="true"]')).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
  await page.goto('/');
});

test('without a filter, the screen shows the six figures and 40 rows', async ({ page }) => {
  await openInsurance(page);
  await expectFigures(page, ALL_FIGURES);
  await expect(insuranceRows(page)).toHaveCount(40);
  // In the order of the numbers.
  expect(await rowNumbers(page)).toEqual(
    Array.from({ length: 40 }, (_, index) => String(index + 1).padStart(3, '0')),
  );
});

test('three filters narrow the figures and the table together', async ({ page }) => {
  await openInsurance(page);
  await filter(page, 'Județ').selectOption('Călărași');
  await filter(page, 'Cultură').selectOption('Lucernă');
  await filter(page, 'Asigurător').selectOption('AgroProtect (demo)');
  await expect(insuranceRows(page)).toHaveCount(2);
  const cells = await rowCells(page);
  expect(cells.map((row) => [row[0], row[STATUS]])).toEqual([
    ['012', 'Asigurată'],
    ['013', 'Necesită atenție'],
  ]);
  await expectFigures(page, ['75,52 ha', '62,83 ha', '12,69 ha', '83,2 %', '2', '0']);
});

test('a provider keeps its parcels, also those of an expired policy', async ({ page }) => {
  await openInsurance(page);
  await filter(page, 'Asigurător').selectOption('Asigurări Câmpia (demo)');
  await expect(insuranceRows(page)).toHaveCount(12);
  const cells = await rowCells(page);
  expect(cells.every((row) => row[PROVIDER] === 'Asigurări Câmpia (demo)')).toBe(true);
  expect(cells.filter((row) => isoDate(row[END_DATE] ?? null) < TODAY)).toHaveLength(3);
  await expect(figure(page, INSURED_PARCELS)).toHaveText('9');
  await expect(figure(page, UNINSURED_PARCELS)).toHaveText('3');
});

test('uninsured parcels: 9 with empty policy cells and 4 with an expired policy', async ({
  page,
}) => {
  await openInsurance(page);
  await filter(page, 'Asigurare').selectOption('Neasigurate');
  await expect(insuranceRows(page)).toHaveCount(13);
  const cells = await rowCells(page);
  const withoutPolicy = cells.filter((row) => POLICY_CELLS.every((index) => row[index] === ''));
  const expired = cells.filter(
    (row) => row[POLICY_NUMBER] !== '' && isoDate(row[END_DATE] ?? null) < TODAY,
  );
  expect(withoutPolicy).toHaveLength(9);
  expect(expired).toHaveLength(4);
  expect(cells.every((row) => row[STATUS] === 'Neasigurată')).toBe(true);
});

test('a holding narrows the companies and is chosen in the client tree', async ({ page }) => {
  await openInsurance(page);
  await expect(options(page, 'Companie')).toHaveCount(5);
  await filter(page, 'Holding').selectOption(HOLDING);
  await expect(options(page, 'Companie')).toHaveText([
    'Toate companiile',
    COMPANY,
    'Green Fields SRL (demo)',
  ]);
  await expect(insuranceRows(page)).toHaveCount(16);

  // "All" companies keeps the holding; "all" holdings clears the choice.
  await filter(page, 'Companie').selectOption(COMPANY);
  await expect(insuranceRows(page)).toHaveCount(10);
  await filter(page, 'Companie').selectOption('Toate companiile');
  await expect(filter(page, 'Holding')).toHaveValue('holding-01');
  await expect(insuranceRows(page)).toHaveCount(16);
  await expectTreeChoice(page, HOLDING);

  await openInsurance(page);
  await filter(page, 'Holding').selectOption('Toate holdingurile');
  await expect(insuranceRows(page)).toHaveCount(40);
  await expectTreeChoice(page, null);
});

test('a company chosen in the list shows its holding', async ({ page }) => {
  await openInsurance(page);
  await filter(page, 'Companie').selectOption(COMPANY);
  await expect(filter(page, 'Holding')).toHaveValue('holding-01');
  await expect(options(page, 'Companie')).toHaveCount(3);
  await expectTreeChoice(page, COMPANY);
});

test('an APIA code chosen in the client tree shows its owner', async ({ page }) => {
  await openScreen(page, 'Hartă');
  await client(page, 'RO900000001').click();
  await expect(client(page, 'RO900000001')).toHaveAttribute('aria-current', 'true');
  await openInsurance(page);
  await expect(filter(page, 'Companie')).toHaveValue('company-01');
  await expect(filter(page, 'Companie').locator('option:checked')).toHaveText(COMPANY);
  await expect(insuranceRows(page)).toHaveCount(10);
});

test('the company user sees its own holding and company, and no farmer list', async ({ page }) => {
  await switchAccount(page, 'user-company');
  await openInsurance(page);
  await expect(options(page, 'Holding')).toHaveText(['Toate holdingurile', HOLDING]);
  await expect(options(page, 'Companie')).toHaveText(['Toate companiile', COMPANY]);
  await expect(filter(page, 'Fermier')).toHaveCount(0);
  await expect(insuranceRows(page)).toHaveCount(10);
  await expect(figure(page, TOTAL_AREA)).toHaveText('278,11 ha');
  await expect(figure(page, INSURED_SHARE)).toHaveText('66,6 %');
});

test('the farmer sees only the own farmer list', async ({ page }) => {
  await switchAccount(page, 'user-farmer');
  await openInsurance(page);
  await expect(filter(page, 'Holding')).toHaveCount(0);
  await expect(filter(page, 'Companie')).toHaveCount(0);
  await expect(options(page, 'Fermier')).toHaveText(['Toți fermierii', 'Ion Popescu (demo)']);
  await expect(insuranceRows(page)).toHaveCount(4);
  await expect(figure(page, TOTAL_AREA)).toHaveText('185,77 ha');
  await expect(figure(page, INSURED_SHARE)).toHaveText('51,2 %');
});

test('no match shows an empty state, and "clear filters" brings back every parcel', async ({
  page,
}) => {
  await openInsurance(page);
  await filter(page, 'Companie').selectOption('Terra Dobrogea SRL (demo)');
  await filter(page, 'Județ').selectOption('Ilfov');
  await expect(emptyState(page)).toBeVisible();
  await expect(insuranceTable(page)).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('definition')).toHaveCount(0);
  await expect(page.getByRole('main')).not.toContainText('NaN');

  await clearFilters(page).click();
  await expect(insuranceRows(page)).toHaveCount(40);
  await expectFigures(page, ALL_FIGURES);
  for (const name of FILTERS) await expect(filter(page, name)).toHaveValue('');
  await expectTreeChoice(page, null);
});

test('a new company without parcels shows the empty state without NaN', async ({ page }) => {
  await openScreen(page, 'Clienți');
  await addCompany(page);
  await openInsurance(page);
  await filter(page, 'Companie').selectOption(NEW_COMPANY);
  await expect(emptyState(page)).toBeVisible();
  await expect(page.getByRole('main')).not.toContainText('NaN');
  await expect(clearFilters(page)).toBeVisible();
});

test('a click on a row opens "Asigurare" of that parcel; the navigation opens "General"', async ({
  page,
}) => {
  await openInsurance(page);
  await insuranceRows(page).filter({ hasText: 'DEMO-00013' }).click();
  await expect(page).toHaveURL(/\/parcela$/);
  const main = page.getByRole('main');
  await expect(main.getByRole('tab', { selected: true })).toHaveText(['Asigurare']);
  const tab = main.getByRole('tabpanel', { name: 'Asigurare', exact: true });
  await expect(tab).toContainText('DEMO-00013');
  await main.getByRole('tab', { name: 'General', exact: true }).click();
  await expect(main.getByRole('tabpanel', { name: 'General' })).toContainText('013');

  await openScreen(page, 'Hartă');
  await openScreen(page, 'Detalii parcelă');
  await expect(main.getByRole('tab', { selected: true })).toHaveText(['General']);
});

test('the keyboard opens a row through its number', async ({ page }) => {
  await openInsurance(page);
  await insuranceRows(page).first().getByRole('button', { name: '001', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main').getByRole('tab', { selected: true })).toHaveText([
    'Asigurare',
  ]);
});

for (const userId of USERS) {
  test(`${userId} sees no placeholder, and every filter, button and row works`, async ({
    page,
  }) => {
    await switchAccount(page, userId);
    await openInsurance(page);
    await expect(page.getByText('Planificat pentru faza 5')).toHaveCount(0);
    await expect(page.getByText('Analiza asigurărilor nu este încă disponibilă')).toHaveCount(0);
    const all = await insuranceRows(page).count();
    expect(all).toBeGreaterThan(0);
    for (const name of FILTERS) {
      const list = filter(page, name);
      if ((await list.count()) === 0) continue;
      await list.selectOption({ index: 1 });
      await expect(insuranceRows(page).or(emptyState(page)).first()).toBeVisible();
      // A reload clears the filters, which are not stored (AD-10).
      await page.goto('/asigurari');
      await expect(insuranceRows(page)).toHaveCount(all);
    }

    // Every policy of this provider insures its parcel today, in each role.
    await filter(page, 'Asigurare').selectOption('Neasigurate');
    await filter(page, 'Asigurător').selectOption('Holda Asig (demo)');
    await expect(emptyState(page)).toBeVisible();
    await clearFilters(page).click();
    await expect(insuranceRows(page)).toHaveCount(all);

    await insuranceRows(page).first().click();
    await expect(page.getByRole('main').getByRole('tab', { selected: true })).toHaveText([
      'Asigurare',
    ]);
  });
}
