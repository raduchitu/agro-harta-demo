/** Story 4.1: the clients screen, and the changed clients on the other screens. */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { clientField, optionsOf } from './support/import';
import {
  client,
  map,
  panel,
  parcelCount,
  parcelSummary,
  stubTiles,
  switchAccount,
  tableRow,
  tableRows,
} from './support/map';

const HOLDING = 'Agro Group Câmpia (demo)';
const OTHER_HOLDING = 'Dobrogea Agri Holding (demo)';
const COMPANY = 'Agro Farm SRL (demo)';
const INDEPENDENT = 'Teleorman Cereale SRL (demo)';
const FARMER = 'Maria Ionescu (demo)';

/** Every row for the administrator: the name, then the CUI or CNP with the county, then the parcels. */
const ALL_ROWS = [
  'Agro Group Câmpia (demo) | 16 parcele',
  'Agro Farm SRL (demo) | CUI DEMO-0001, Ialomița | 10 parcele',
  'RO900000001 | 6 parcele',
  'RO900000002 | 4 parcele',
  'Green Fields SRL (demo) | CUI DEMO-0002, Călărași | 6 parcele',
  'RO900000003 | 6 parcele',
  'Dobrogea Agri Holding (demo) | 7 parcele',
  'Terra Dobrogea SRL (demo) | CUI DEMO-0003, Constanța | 7 parcele',
  'RO900000004 | 7 parcele',
  'Teleorman Cereale SRL (demo) | CUI DEMO-0004, Teleorman | 6 parcele',
  'RO900000005 | 6 parcele',
  'Ion Popescu (demo) | CNP DEMO-1001, Ialomița | 4 parcele',
  'RO900000006 | 4 parcele',
  'Maria Ionescu (demo) | CNP DEMO-1002, Ilfov | 5 parcele',
  'RO900000007 | 5 parcele',
  'Vasile Dumitru (demo) | CNP DEMO-1003, Teleorman | 2 parcele',
  'RO900000008 | 2 parcele',
];

const hierarchy = (page: Page) => page.getByRole('list', { name: 'Ierarhie clienți' });
/** The row of a client, without the rows below it. */
const row = (page: Page, name: string) =>
  hierarchy(page)
    .locator('li > div')
    .filter({ has: page.getByText(name, { exact: true }) });
/** The client with everything below it. */
const branch = (page: Page, name: string) => row(page, name).locator('..');
const toggle = (page: Page, name: string) =>
  hierarchy(page).getByRole('button', { name: `Conținut: ${name}`, exact: true });
const addButton = (page: Page, type: 'holding' | 'companie' | 'fermier') =>
  page.getByRole('button', { name: `Adaugă ${type}` });
const editButton = (page: Page, name: string) =>
  hierarchy(page).getByRole('button', { name: `Modifică: ${name}`, exact: true });

const form = (page: Page) => page.getByRole('dialog');
const textField = (page: Page, name: 'Nume' | 'CUI' | 'CNP') =>
  form(page).getByRole('textbox', { name, exact: true });
const countyField = (page: Page) => form(page).getByRole('combobox', { name: 'Județ' });
const holdingField = (page: Page) => form(page).getByRole('combobox', { name: 'Holding' });
const submit = (page: Page) => form(page).getByRole('button', { name: 'Salvează' }).click();

async function expectSaved(page: Page) {
  await submit(page);
  await expect(form(page)).toBeHidden();
}

/** The message beside the field, which a screen reader reads with the field. */
const expectError = (field: Locator, message: string) =>
  expect(field).toHaveAccessibleDescription(message);

/** The visible rows, in the form of `ALL_ROWS`. */
const visibleRows = (page: Page) =>
  hierarchy(page)
    .locator('li > div:visible')
    .evaluateAll((rows) =>
      rows.map((element) =>
        [...element.querySelectorAll('p, :scope > span:last-of-type')]
          .map(({ textContent }) => textContent)
          .filter((text) => text !== '')
          .join(' | '),
      ),
    );
const expectRows = (page: Page, rows: string[]) =>
  expect.poll(() => visibleRows(page)).toEqual(rows);

const storedData = (page: Page) => page.evaluate(() => JSON.stringify({ ...localStorage }));

async function openScreen(page: Page, name: 'Clienți' | 'Hartă' | 'Import SHP') {
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  await nav.getByRole('link', { name, exact: true }).click();
  if (name === 'Hartă') await expect(map(page)).toHaveAttribute('data-ready', 'true');
}

async function moveCompany(page: Page, name: string, holding: string) {
  await editButton(page, name).click();
  await holdingField(page).selectOption({ label: holding });
  await expectSaved(page);
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
  await page.goto('/clienti');
  await expect(hierarchy(page)).toBeVisible();
});

test('the administrator sees every client with its data, and collapses a holding', async ({
  page,
}) => {
  await expectRows(page, ALL_ROWS);
  await toggle(page, HOLDING).click();
  await expect(toggle(page, HOLDING)).toHaveAttribute('aria-expanded', 'false');
  await expectRows(page, [...ALL_ROWS.slice(0, 1), ...ALL_ROWS.slice(6)]);
  await toggle(page, HOLDING).click();
  await expectRows(page, ALL_ROWS);
});

test('a new holding, company and farmer show in both trees, also after a reload', async ({
  page,
}) => {
  await addButton(page, 'holding').click();
  await textField(page, 'Nume').fill('  Holding Test ');
  await expectSaved(page);

  await addButton(page, 'companie').click();
  await textField(page, 'Nume').fill('Companie Test SRL');
  await textField(page, 'CUI').fill('TEST-0001');
  await countyField(page).selectOption('Dolj');
  await holdingField(page).selectOption({ label: 'Holding Test' });
  await expectSaved(page);

  await addButton(page, 'fermier').click();
  await textField(page, 'Nume').fill('Fermier Test');
  await textField(page, 'CNP').fill('TEST-1001');
  await countyField(page).selectOption('Olt');
  await expectSaved(page);

  await page.reload();
  await expectRows(page, [
    ...ALL_ROWS.slice(0, 9),
    'Holding Test | 0 parcele',
    'Companie Test SRL | CUI TEST-0001, Dolj | 0 parcele',
    ...ALL_ROWS.slice(9),
    'Fermier Test | CNP TEST-1001, Olt | 0 parcele',
  ]);
  await expect(branch(page, 'Holding Test')).toContainText('Companie Test SRL');

  await openScreen(page, 'Hartă');
  for (const name of ['Holding Test', 'Companie Test SRL', 'Fermier Test']) {
    await expect(client(page, name)).toHaveAccessibleName(`${name}, 0 parcele`);
  }
  await expect(client(page, 'Holding Test').locator('../..')).toContainText('Companie Test SRL');
});

test('a collapsed holding opens for a new company and for a moved one', async ({ page }) => {
  await toggle(page, HOLDING).click();
  await addButton(page, 'companie').click();
  await textField(page, 'Nume').fill('Companie Test SRL');
  await textField(page, 'CUI').fill('TEST-0001');
  await countyField(page).selectOption('Dolj');
  await holdingField(page).selectOption({ label: HOLDING });
  await expectSaved(page);
  await expect(toggle(page, HOLDING)).toHaveAttribute('aria-expanded', 'true');
  await expect(row(page, 'Companie Test SRL')).toBeVisible();

  await toggle(page, OTHER_HOLDING).click();
  await moveCompany(page, 'Companie Test SRL', OTHER_HOLDING);
  await expect(toggle(page, OTHER_HOLDING)).toHaveAttribute('aria-expanded', 'true');
  await expect(branch(page, OTHER_HOLDING)).toContainText('Companie Test SRL');
  await expect(row(page, 'Companie Test SRL')).toBeVisible();
});

test('an independent company moves to a holding with its parcels, and back', async ({ page }) => {
  await moveCompany(page, INDEPENDENT, OTHER_HOLDING);
  await expectRows(page, [
    ...ALL_ROWS.slice(0, 6),
    'Dobrogea Agri Holding (demo) | 13 parcele',
    ...ALL_ROWS.slice(7),
  ]);
  await expect(branch(page, OTHER_HOLDING)).toContainText(INDEPENDENT);

  await moveCompany(page, INDEPENDENT, 'Fără holding');
  await expectRows(page, ALL_ROWS);
  await expect(branch(page, OTHER_HOLDING)).not.toContainText(INDEPENDENT);
});

test('a renamed farmer keeps the place and has the new name on every screen', async ({ page }) => {
  const newName = 'Maria Popa (demo)';
  await editButton(page, FARMER).click();
  await textField(page, 'Nume').fill(newName);
  await expectSaved(page);
  await expectRows(
    page,
    ALL_ROWS.map((text) => text.replace(FARMER, newName)),
  );

  await openScreen(page, 'Hartă');
  const topLevel = page.getByRole('list', { name: 'Ierarhie clienți' }).locator(':scope > li');
  await expect(topLevel.nth(4)).toContainText(newName);
  await expect(tableRow(page, '001')).toContainText(newName);

  await openScreen(page, 'Import SHP');
  await expect(optionsOf(clientField(page)).nth(5)).toHaveText(`${newName}, CNP DEMO-1002`);
});

test('a company that leaves the filtered holding loses the selection of its parcel', async ({
  page,
}) => {
  await openScreen(page, 'Hartă');
  await client(page, HOLDING).click();
  await tableRow(page, '006').getByRole('button').click();
  await expect(parcelSummary(page).first()).toHaveText('006');

  await openScreen(page, 'Clienți');
  await moveCompany(page, COMPANY, OTHER_HOLDING);
  await openScreen(page, 'Hartă');
  await expect(client(page, HOLDING)).toHaveAttribute('aria-current', 'true');
  await expect(parcelCount(page)).toHaveText('6 parcele vizibile');
  await expect(tableRows(page)).toHaveCount(6);
  await expect(panel(page, 'Detalii')).toContainText('Selectează o parcelă');
});

test('a company that only changes its county keeps the selection of its parcel', async ({
  page,
}) => {
  await openScreen(page, 'Hartă');
  await client(page, HOLDING).click();
  await tableRow(page, '006').getByRole('button').click();

  await openScreen(page, 'Clienți');
  // The filter of the map does not narrow this screen.
  await expectRows(page, ALL_ROWS);
  await editButton(page, COMPANY).click();
  await countyField(page).selectOption('Dolj');
  await expectSaved(page);
  await openScreen(page, 'Hartă');
  await expect(client(page, HOLDING)).toHaveAttribute('aria-current', 'true');
  await expect(parcelSummary(page).first()).toHaveText('006');
});

test('the form names every missing value together, until each is corrected', async ({ page }) => {
  const before = await storedData(page);

  await addButton(page, 'holding').click();
  await textField(page, 'Nume').fill('   ');
  await submit(page);
  await expectError(textField(page, 'Nume'), 'Scrie numele.');
  await page.keyboard.press('Escape');

  await addButton(page, 'companie').click();
  // No message before the first attempt to save.
  await expectError(textField(page, 'Nume'), '');
  await submit(page);
  await expectError(textField(page, 'Nume'), 'Scrie numele.');
  await expectError(textField(page, 'CUI'), 'Scrie CUI-ul.');
  await expectError(countyField(page), 'Alege județul.');
  await textField(page, 'Nume').fill('Companie Test SRL');
  await expectError(textField(page, 'Nume'), '');
  await expectError(textField(page, 'CUI'), 'Scrie CUI-ul.');
  await textField(page, 'CUI').fill('TEST-0001');
  await expectError(textField(page, 'CUI'), '');
  await countyField(page).selectOption('Dolj');
  await expectError(countyField(page), '');
  await page.keyboard.press('Escape');

  await addButton(page, 'fermier').click();
  await textField(page, 'CNP').fill('   ');
  await submit(page);
  await expectError(textField(page, 'Nume'), 'Scrie numele.');
  await expectError(textField(page, 'CNP'), 'Scrie CNP-ul.');
  await expectError(countyField(page), 'Alege județul.');
  await page.keyboard.press('Escape');

  await expectRows(page, ALL_ROWS);
  expect(await storedData(page)).toBe(before);
});

test('the form refuses a name, a CUI and a CNP that another client has', async ({ page }) => {
  const before = await storedData(page);
  const nameTaken = 'Alt client de același tip are deja acest nume.';

  await addButton(page, 'holding').click();
  await textField(page, 'Nume').fill(`  ${OTHER_HOLDING.toUpperCase()} `);
  await submit(page);
  await expectError(textField(page, 'Nume'), nameTaken);
  await page.keyboard.press('Escape');

  await addButton(page, 'companie').click();
  await textField(page, 'Nume').fill(`  ${COMPANY.toUpperCase()} `);
  await textField(page, 'CUI').fill('DEMO-0001');
  await countyField(page).selectOption('Dolj');
  await submit(page);
  await expectError(textField(page, 'Nume'), nameTaken);
  await expectError(textField(page, 'CUI'), 'Altă companie are deja acest CUI.');
  await page.keyboard.press('Escape');

  await addButton(page, 'fermier').click();
  await textField(page, 'Nume').fill('Fermier Test');
  await textField(page, 'CNP').fill('demo-1001');
  await countyField(page).selectOption('Dolj');
  await submit(page);
  await expectError(textField(page, 'CNP'), 'Alt fermier are deja acest CNP.');
  await page.keyboard.press('Escape');

  await expectRows(page, ALL_ROWS);
  expect(await storedData(page)).toBe(before);
});

for (const [way, cancel] of [
  ['"Renunță"', (page: Page) => form(page).getByRole('button', { name: 'Renunță' }).click()],
  ['Escape', (page: Page) => page.keyboard.press('Escape')],
] as const) {
  test(`${way} discards the input, and the form opens with the stored values`, async ({ page }) => {
    const before = await storedData(page);
    await editButton(page, COMPANY).click();
    await textField(page, 'Nume').fill('Alt nume');
    await countyField(page).selectOption('Dolj');
    await holdingField(page).selectOption({ label: 'Fără holding' });
    await cancel(page);
    await expect(form(page)).toBeHidden();
    await expectRows(page, ALL_ROWS);
    expect(await storedData(page)).toBe(before);

    await editButton(page, COMPANY).click();
    await expect(textField(page, 'Nume')).toHaveValue(COMPANY);
    await expect(textField(page, 'CUI')).toHaveValue('DEMO-0001');
    await expect(countyField(page)).toHaveValue('Ialomița');
    await expect(holdingField(page)).toHaveValue('holding-01');
  });
}

test('a save leads to the saved client, and a cancel back to the opener', async ({ page }) => {
  await addButton(page, 'fermier').click();
  await textField(page, 'Nume').fill('Fermier Test');
  await textField(page, 'CNP').fill('TEST-1001');
  await countyField(page).selectOption('Olt');
  await expectSaved(page);
  await expect(editButton(page, 'Fermier Test')).toBeFocused();
  await expect(row(page, 'Fermier Test')).toBeInViewport({ ratio: 1 });

  await moveCompany(page, INDEPENDENT, OTHER_HOLDING);
  await expect(editButton(page, INDEPENDENT)).toBeFocused();
  await expect(row(page, INDEPENDENT)).toBeInViewport({ ratio: 1 });

  // Also after a save: the saved client gets the focus only once.
  await addButton(page, 'holding').click();
  await form(page).getByRole('button', { name: 'Renunță' }).click();
  await expect(form(page)).toBeHidden();
  await expect(addButton(page, 'holding')).toBeFocused();

  await editButton(page, COMPANY).click();
  await page.keyboard.press('Escape');
  await expect(form(page)).toBeHidden();
  await expect(editButton(page, COMPANY)).toBeFocused();
});

test('the farmer form asks for no CNP of a real person, new or existing', async ({ page }) => {
  const request = form(page).getByText('Nu introduce CNP-ul unei persoane reale.');
  await addButton(page, 'fermier').click();
  await expect(request).toBeVisible();
  await page.keyboard.press('Escape');
  await editButton(page, FARMER).click();
  await expect(request).toBeVisible();
  await page.keyboard.press('Escape');
  await editButton(page, COMPANY).click();
  await expect(textField(page, 'CUI')).toBeVisible();
  await expect(request).toHaveCount(0);
});

test('other users see only their own clients, without a control to add or edit', async ({
  page,
}) => {
  const controls = page.getByRole('button', { name: /Adaugă|Modifică/ });
  await expect(controls).toHaveCount(3 + 9);

  await switchAccount(page, 'user-company');
  await expectRows(page, ['Agro Group Câmpia (demo) | 10 parcele', ...ALL_ROWS.slice(1, 4)]);
  await expect(branch(page, HOLDING)).toContainText(COMPANY);
  await expect(controls).toHaveCount(0);

  await switchAccount(page, 'user-farmer');
  await expectRows(page, ALL_ROWS.slice(11, 13));
  await expect(controls).toHaveCount(0);
});

test('an account switch shows every level expanded', async ({ page }) => {
  await toggle(page, HOLDING).click();
  await toggle(page, FARMER).click();
  await switchAccount(page, 'user-company');
  await expect(toggle(page, HOLDING)).toHaveAttribute('aria-expanded', 'true');
  await switchAccount(page, 'user-admin');
  await expectRows(page, ALL_ROWS);
});

test('the import screen tells two farmers with the same name apart by the CNP', async ({
  page,
}) => {
  await addButton(page, 'fermier').click();
  await textField(page, 'Nume').fill(FARMER);
  await textField(page, 'CNP').fill('DEMO-1099');
  await countyField(page).selectOption('Ilfov');
  await expectSaved(page);

  await openScreen(page, 'Import SHP');
  await expect(optionsOf(clientField(page))).toHaveText([
    'Agro Farm SRL (demo)',
    'Green Fields SRL (demo)',
    'Terra Dobrogea SRL (demo)',
    'Teleorman Cereale SRL (demo)',
    'Ion Popescu (demo), CNP DEMO-1001',
    'Maria Ionescu (demo), CNP DEMO-1002',
    'Vasile Dumitru (demo), CNP DEMO-1003',
    'Maria Ionescu (demo), CNP DEMO-1099',
  ]);
});
