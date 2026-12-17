/** Story 5.2: the filters that the parcel table, the dashboard and the insurance screen share. */
import { expect, test, type Page } from '@playwright/test';
import { openScreen } from './support/clients';
import {
  clearFilters,
  filter,
  insuranceRows,
  openInsurance,
  rowNumbers,
  tableProvider,
} from './support/insurance';
import {
  client,
  stubTiles,
  switchAccount,
  tableFilter,
  tableRows,
  tableSearch,
} from './support/map';

const PROVIDER = 'Holda Asig (demo)';

const totals = (page: Page) =>
  page.getByRole('main').getByRole('list', { name: 'Totaluri', exact: true });
const activeFilters = (page: Page) =>
  page.getByRole('main').getByRole('list', { name: 'Filtre active', exact: true });

/** Each total of the dashboard as `label | value`. */
const totalTexts = (page: Page) =>
  totals(page)
    .getByRole('listitem')
    .evaluateAll((items) =>
      items.map((item) =>
        [...item.querySelectorAll('span')].map(({ textContent }) => textContent).join(' | '),
      ),
    );

async function openDashboard(page: Page) {
  await openScreen(page, 'Panou general');
  await expect(page.getByRole('heading', { name: 'Panou general', level: 1 })).toBeVisible();
}

/** The parcel numbers of the table on the map, from top to bottom. */
const tableNumbers = (page: Page) => tableRows(page).getByRole('button').allTextContents();

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
  await page.goto('/');
});

test('a provider chosen on the insurance screen narrows the parcel table', async ({ page }) => {
  await openInsurance(page);
  await filter(page, 'Asigurător').selectOption(PROVIDER);
  await expect(insuranceRows(page)).toHaveCount(7);
  const numbers = await rowNumbers(page);

  await openScreen(page, 'Hartă');
  await expect(tableProvider(page)).toHaveValue(PROVIDER);
  await expect.poll(() => tableNumbers(page)).toEqual(numbers);
});

test('a provider chosen in the parcel table narrows the insurance screen', async ({ page }) => {
  await openScreen(page, 'Hartă');
  await tableProvider(page).selectOption(PROVIDER);
  await expect(tableRows(page)).toHaveCount(7);
  await openInsurance(page);
  await expect(filter(page, 'Asigurător')).toHaveValue(PROVIDER);
  await expect(insuranceRows(page)).toHaveCount(7);
});

test('the uninsured filter leaves the parcel table and its status filter alone', async ({
  page,
}) => {
  await openInsurance(page);
  await filter(page, 'Asigurare').selectOption('Neasigurate');
  await expect(insuranceRows(page)).toHaveCount(13);

  await openScreen(page, 'Hartă');
  await expect(tableRows(page)).toHaveCount(40);
  await expect(tableFilter(page, 'Asigurare')).toHaveValue('');
});

test('the clear button of the parcel table keeps the insured filter', async ({ page }) => {
  await openInsurance(page);
  await filter(page, 'Asigurare').selectOption('Asigurate');
  await openScreen(page, 'Hartă');
  await tableSearch(page).fill('nicio parcelă');
  await expect(tableRows(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Șterge căutarea și filtrele', exact: true }).click();
  await expect(tableRows(page)).toHaveCount(40);

  await openInsurance(page);
  await expect(filter(page, 'Asigurare')).toHaveValue('insured');
  await expect(insuranceRows(page)).toHaveCount(27);
});

test('the search narrows the parcel table only, and stays there', async ({ page }) => {
  await openScreen(page, 'Hartă');
  await tableSearch(page).fill('Amara');
  await expect(tableRows(page)).not.toHaveCount(40);
  await openInsurance(page);
  await expect(insuranceRows(page)).toHaveCount(40);

  await openScreen(page, 'Hartă');
  await expect(tableSearch(page)).toHaveValue('Amara');
});

test('three filters give the same parcels and hectares on the three screens', async ({ page }) => {
  await openInsurance(page);
  await filter(page, 'Județ').selectOption('Ialomița');
  await filter(page, 'Cultură').selectOption('Grâu');
  await filter(page, 'Asigurător').selectOption('AgroProtect (demo)');
  await expect(insuranceRows(page)).toHaveCount(3);
  const numbers = await rowNumbers(page);
  const figures = page.getByRole('main').getByRole('definition');
  const totalHa = await figures.first().textContent();
  const insuredHa = await figures.nth(1).textContent();

  await openDashboard(page);
  await expect
    .poll(() => totalTexts(page))
    .toEqual([
      'Holdinguri | 2',
      'Companii | 4',
      'Fermieri | 3',
      `Parcele | ${String(numbers.length)}`,
      `Suprafață totală | ${totalHa ?? ''}`,
    ]);
  await expect(page.getByRole('main').getByRole('definition').first()).toHaveText(insuredHa ?? '');

  await openScreen(page, 'Hartă');
  await expect.poll(() => tableNumbers(page)).toEqual(numbers);
});

test('the dashboard follows the county, lists it, and counts the clients by choice', async ({
  page,
}) => {
  await openScreen(page, 'Hartă');
  await tableFilter(page, 'Județ').selectOption('Ilfov');
  await openDashboard(page);
  await expect
    .poll(() => totalTexts(page))
    .toEqual([
      'Holdinguri | 2',
      'Companii | 4',
      'Fermieri | 3',
      'Parcele | 5',
      'Suprafață totală | 197,98 ha',
    ]);
  await expect(activeFilters(page).getByRole('listitem')).toHaveText(['Județ: Ilfov']);
});

test('the dashboard follows the insured filter of the insurance screen', async ({ page }) => {
  await openInsurance(page);
  await filter(page, 'Asigurare').selectOption('Asigurate');
  await filter(page, 'Asigurător').selectOption(PROVIDER);
  await openDashboard(page);
  await expect(activeFilters(page).getByRole('listitem')).toHaveText([
    'Asigurare: Asigurate',
    `Asigurător: ${PROVIDER}`,
  ]);
  await openInsurance(page);
  await filter(page, 'Asigurător').selectOption('Toți asigurătorii');
  await openDashboard(page);
  await expect.poll(async () => (await totalTexts(page)).at(3)).toBe('Parcele | 27');
});

test('"clear filters" on the dashboard clears the filters and the client', async ({ page }) => {
  await openScreen(page, 'Hartă');
  await client(page, 'Agro Farm SRL (demo)').click();
  await tableFilter(page, 'Cultură').selectOption('Grâu');
  await openInsurance(page);
  await filter(page, 'Asigurare').selectOption('Asigurate');
  await openDashboard(page);
  await expect(activeFilters(page).getByRole('listitem')).toHaveText([
    'Cultură: Grâu',
    'Asigurare: Asigurate',
  ]);

  await clearFilters(page).click();
  await expect(activeFilters(page)).toHaveCount(0);
  await expect(clearFilters(page)).toHaveCount(0);
  await expect(page.getByText('Client selectat:')).toHaveCount(0);
  await expect
    .poll(() => totalTexts(page))
    .toEqual([
      'Holdinguri | 2',
      'Companii | 4',
      'Fermieri | 3',
      'Parcele | 40',
      'Suprafață totală | 1.294,71 ha',
    ]);
  await openScreen(page, 'Hartă');
  const tree = page.getByRole('list', { name: 'Ierarhie clienți' });
  await expect(tree.locator('[aria-current="true"]')).toHaveCount(0);
  await expect(tableRows(page)).toHaveCount(40);
});

test('an account switch and a data reset clear every filter', async ({ page }) => {
  const setFilters = async () => {
    await openScreen(page, 'Hartă');
    await tableSearch(page).fill('a');
    await tableFilter(page, 'Asigurare').selectOption('Asigurată');
    await openInsurance(page);
    await filter(page, 'Județ').selectOption('Ialomița');
    await filter(page, 'Cultură').selectOption('Grâu');
    await filter(page, 'Asigurare').selectOption('Asigurate');
    await filter(page, 'Asigurător').selectOption('AgroProtect (demo)');
    await filter(page, 'Fermier').selectOption('Ion Popescu (demo)');
  };
  const expectCleared = async () => {
    for (const name of ['Fermier', 'Județ', 'Cultură', 'Asigurare', 'Asigurător']) {
      await expect(filter(page, name)).toHaveValue('');
    }
    await openScreen(page, 'Hartă');
    await expect(tableSearch(page)).toHaveValue('');
    for (const name of ['Județ', 'Cultură', 'Asigurare'] as const) {
      await expect(tableFilter(page, name)).toHaveValue('');
    }
    await expect(tableProvider(page)).toHaveValue('');
  };

  await setFilters();
  await switchAccount(page, 'user-farmer');
  await openInsurance(page);
  await expectCleared();

  await setFilters();
  await page.getByRole('button', { name: /^Cont:/ }).click();
  await page.getByRole('button', { name: 'Resetează datele demo' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Resetează' }).click();
  await openInsurance(page);
  await expectCleared();
});
