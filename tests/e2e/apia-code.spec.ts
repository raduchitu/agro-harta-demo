/** Story 4.7: one APIA code per client, its name, its explanation and its correction. */
import { expect, test, type Page } from '@playwright/test';
import {
  addCompany,
  chooseClient,
  correctButton,
  editButton,
  EXPLANATION,
  INVALID_CODE,
  NEW_COMPANY,
  NEW_COMPANY_ROW,
  storeTwoCodes,
  TAKEN_CODE,
} from './support/apiaCode';
import {
  addRoCode,
  ALL_ROWS,
  expectError,
  expectRows,
  expectSaved,
  form,
  hierarchy,
  openScreen,
  roButton,
  roCodeField,
  storedData,
  submit,
} from './support/clients';
import {
  addCodeButton,
  chooseFile,
  chooseRoIdentifier,
  chosenCode,
  clientField,
  confirmButton,
  dropZone,
  expectPreview,
  fileButton,
  importResult,
  newCodeField,
  optionsOf,
  roField,
  samplePath,
  storedTables,
  warnings,
} from './support/import';
import { client, SEED, stubTiles, switchAccount, tableRow, tableRows } from './support/map';

const COMPANY = 'Agro Farm SRL (demo)';
const IALOMITA = 'demo-ialomita-stereo70.zip';
const TELEORMAN = 'demo-teleorman-fara-prj.zip';
const BRAILA = 'demo-braila-apia.zip';
/** The names that story 4.7 replaced. `COD_RO`, a column of a file, does not match. */
const OLD_NAME = /identificator(ul)? RO|cod(ul|urile)? RO/i;

const addCodeButtons = (page: Page) =>
  page.getByRole('main').getByRole('button', { name: /^Adaugă cod APIA/ });
const correctButtons = (page: Page) =>
  page.getByRole('main').getByRole('button', { name: /^Corectează/ });

async function importSample(page: Page, fileName: string, count: number) {
  await chooseFile(page, samplePath(fileName));
  await expectPreview(page, fileName, count);
  await confirmButton(page).click();
  await expect(importResult(page)).toBeVisible();
}

/** The rows of the earlier data, in the tree of the clients screen. */
const ROWS_WITH_TWO_CODES = [
  ...ALL_ROWS.slice(0, 2),
  'RO900000001 | 6 parcele',
  'RO900000002 | 4 parcele',
  ...ALL_ROWS.slice(3),
];

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
});

test('only a client without a code has a control to add one, until it has it', async ({ page }) => {
  await page.goto('/clienti');
  await expectRows(page, ALL_ROWS);
  await expect(addCodeButtons(page)).toHaveCount(0);
  await openScreen(page, 'Import SHP');
  for (const id of [...SEED.companies, ...SEED.farmers].map((demoClient) => demoClient.id)) {
    await clientField(page).selectOption(id);
    await expect(chosenCode(page)).toBeVisible();
    await expect(newCodeField(page)).toHaveCount(0);
    await expect(addCodeButton(page)).toHaveCount(0);
  }

  await openScreen(page, 'Clienți');
  await addCompany(page);
  await expect(addCodeButtons(page)).toHaveCount(1);
  await openScreen(page, 'Import SHP');
  await chooseClient(page, NEW_COMPANY);
  await expect(newCodeField(page)).toBeVisible();

  await openScreen(page, 'Clienți');
  await addRoCode(page, NEW_COMPANY, 'RO900000099');
  await expect(addCodeButtons(page)).toHaveCount(0);
  await openScreen(page, 'Import SHP');
  await chooseClient(page, NEW_COMPANY);
  await expect(chosenCode(page)).toHaveText('RO900000099');
  await expect(newCodeField(page)).toHaveCount(0);
});

test('the only code is chosen at once and shown as text', async ({ page }) => {
  await page.goto('/import');
  await chooseClient(page, COMPANY);
  await expect(chosenCode(page)).toHaveText('RO900000001');
  await expect(roField(page)).toHaveCount(0);
  await expect(fileButton(page)).toBeEnabled();
});

test('two files go to the same code, and every earlier parcel stays', async ({ page }) => {
  await page.goto('/import');
  await chooseRoIdentifier(page, 'RO900000001');
  await importSample(page, IALOMITA, 4);
  await importSample(page, TELEORMAN, 3);

  const { imports, parcels } = await storedTables(page);
  const added = imports.slice(SEED.imports.length);
  expect(added.map(({ roIdentifierId, fileName }) => [roIdentifierId, fileName])).toEqual([
    ['ro-01', IALOMITA],
    ['ro-01', TELEORMAN],
  ]);
  expect(parcels.slice(0, SEED.parcels.length).map(({ id }) => id)).toEqual(
    SEED.parcels.map(({ id }) => id),
  );
  expect(parcels).toHaveLength(SEED.parcels.length + 7);
});

test('the keyboard alone stores a first code and reaches the file button', async ({ page }) => {
  await page.goto('/clienti');
  await addCompany(page);
  await openScreen(page, 'Import SHP');
  await clientField(page).focus();
  await page.keyboard.type(NEW_COMPANY);
  await expect(clientField(page).locator('option:checked')).toHaveText(NEW_COMPANY);
  await page.keyboard.press('Tab');
  await expect(newCodeField(page)).toBeFocused();
  await page.keyboard.type(' ro900000098 ');
  await page.keyboard.press('Enter');
  await expect(chosenCode(page)).toHaveText('RO900000098');
  await expect(newCodeField(page)).toHaveCount(0);
  await expect(fileButton(page)).toBeEnabled();
  await expect(fileButton(page)).toBeFocused();
});

test('each field for a code has the explanation', async ({ page }) => {
  await page.goto('/clienti');
  await addCompany(page);
  await roButton(page, NEW_COMPANY).click();
  await expect(form(page)).toHaveAccessibleName(`Adaugă cod APIA (RO): ${NEW_COMPANY}`);
  await expect(form(page).getByText(EXPLANATION)).toBeVisible();
  await page.keyboard.press('Escape');

  await openScreen(page, 'Import SHP');
  await expect(page.getByText(EXPLANATION)).toHaveCount(0);
  await chooseClient(page, NEW_COMPANY);
  await expect(page.getByText(EXPLANATION)).toBeVisible();

  await openScreen(page, 'Clienți');
  await addRoCode(page, NEW_COMPANY, 'RO900000099');
  await correctButton(page, 'RO900000099').click();
  await expect(form(page)).toHaveAccessibleName('Corectează codul APIA (RO): RO900000099');
  await expect(form(page).getByText(EXPLANATION)).toBeVisible();
});

test('an unused code is corrected, and the earlier one is free again', async ({ page }) => {
  await page.goto('/clienti');
  await addCompany(page);
  await addRoCode(page, NEW_COMPANY, 'RO900000099');
  // With the keyboard only, from the button that has the focus after the first code.
  await expect(editButton(page, NEW_COMPANY)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(correctButton(page, 'RO900000099')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(roCodeField(page)).toHaveValue('RO900000099');
  await roCodeField(page).focus();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type(' ro900000098 ');
  await page.keyboard.press('Enter');
  await expect(form(page)).toBeHidden();
  await expect(correctButton(page, 'RO900000098')).toBeFocused();

  const rows = [
    ...ALL_ROWS.slice(0, 10),
    NEW_COMPANY_ROW,
    'RO900000098 | 0 parcele',
    ...ALL_ROWS.slice(10),
  ];
  await expectRows(page, rows);
  await page.reload();
  await expectRows(page, rows);

  await addCompany(page, 'A Doua Companie SRL', 'TEST-0002');
  await addRoCode(page, 'A Doua Companie SRL', 'RO900000099');
  await expect(correctButton(page, 'RO900000099')).toBeVisible();
});

test('a wrong correction is refused with the reason at the field', async ({ page }) => {
  await page.goto('/clienti');
  await addCompany(page);
  await addRoCode(page, NEW_COMPANY, 'RO900000099');
  const before = await storedData(page);
  await correctButton(page, 'RO900000099').click();
  for (const [code, message] of [
    ['RO900000001', TAKEN_CODE],
    ['ABC', INVALID_CODE],
  ] as const) {
    await roCodeField(page).fill(code);
    await submit(page);
    await expectError(roCodeField(page), message);
  }
  expect(await storedData(page)).toBe(before);

  // The own code is not a duplicate.
  await roCodeField(page).fill('RO900000099');
  await expectSaved(page);
  await expect(correctButton(page, 'RO900000099')).toBeFocused();
});

test('a code can be corrected until it has an import', async ({ page }) => {
  await page.goto('/clienti');
  await expectRows(page, ALL_ROWS);
  await expect(correctButtons(page)).toHaveCount(0);
  await addCompany(page);
  await addRoCode(page, NEW_COMPANY, 'RO900000099');
  await expect(correctButtons(page)).toHaveCount(1);

  await openScreen(page, 'Import SHP');
  await chooseRoIdentifier(page, 'RO900000099');
  await importSample(page, IALOMITA, 4);
  await openScreen(page, 'Clienți');
  await expect(hierarchy(page)).toContainText('RO900000099');
  await expect(correctButtons(page)).toHaveCount(0);
});

test('a company user has no control to add or correct a code of the own companies', async ({
  page,
}) => {
  const withoutCode = 'A Doua Companie SRL';
  await page.goto('/clienti');
  await addCompany(page);
  await addRoCode(page, NEW_COMPANY, 'RO900000099');
  await addCompany(page, withoutCode, 'TEST-0002');
  await expect(addCodeButtons(page)).toHaveCount(1);
  await expect(roButton(page, withoutCode)).toBeVisible();
  await page.getByRole('button', { name: 'Modifică accesul: Mihai Agro Farm (demo)' }).click();
  for (const name of [NEW_COMPANY, withoutCode]) {
    await form(page).getByRole('checkbox', { name, exact: true }).check();
  }
  await expectSaved(page);
  await switchAccount(page, 'user-company');
  await expect(hierarchy(page)).toContainText('RO900000099');
  await expect(hierarchy(page)).toContainText(withoutCode);
  await expect(correctButtons(page)).toHaveCount(0);
  await expect(addCodeButtons(page)).toHaveCount(0);
});

test('earlier data keeps both codes of a client, in both trees, without a control for a third', async ({
  page,
}) => {
  await storeTwoCodes(page);
  await page.goto('/clienti');
  await expectRows(page, ROWS_WITH_TWO_CODES);
  await expect(addCodeButtons(page)).toHaveCount(0);
  await openScreen(page, 'Hartă');
  await expect(client(page, 'RO900000001')).toHaveAccessibleName('RO900000001, 6 parcele');
  await expect(client(page, 'RO900000002')).toHaveAccessibleName('RO900000002, 4 parcele');

  await switchAccount(page, 'user-company');
  await expect(tableRows(page)).toHaveCount(10);
});

test('earlier data lets the user choose between the codes, and stores the import under it', async ({
  page,
}) => {
  await storeTwoCodes(page);
  await page.goto('/import');
  await chooseClient(page, COMPANY);
  await expect(optionsOf(roField(page))).toHaveText(['RO900000001', 'RO900000002']);
  await expect(roField(page)).toHaveValue('');
  await expect(chosenCode(page)).toHaveCount(0);
  await expect(newCodeField(page)).toHaveCount(0);
  await expect(fileButton(page)).toBeDisabled();
  const hint = dropZone(page).getByRole('paragraph');
  await expect(hint).toHaveText('Alege întâi un cod APIA (RO) din listă.');

  await roField(page).selectOption({ label: 'RO900000002' });
  await expect(hint).toHaveText(/^Trage aici un fișier ZIP/);
  await importSample(page, IALOMITA, 4);
  await expect(importResult(page)).toContainText('pentru RO900000002.');
  expect((await storedTables(page)).imports.at(-1)?.roIdentifierId).toBe('ro-02');
});

test('no screen uses an old name of the code', async ({ page }) => {
  /** The visible and the spoken texts of the whole page. */
  const expectNewName = async () => {
    const texts = await page.evaluate(() => [
      document.body.innerText,
      ...['aria-label', 'placeholder', 'title'].flatMap((name) =>
        [...document.querySelectorAll(`[${name}]`)].map((el) => el.getAttribute(name) ?? ''),
      ),
    ]);
    expect(texts.filter((text) => OLD_NAME.test(text))).toEqual([]);
  };

  await page.goto('/clienti');
  await expectRows(page, ALL_ROWS);
  await addCompany(page);
  await expectNewName();
  await page.getByRole('button', { name: 'Modifică accesul: Mihai Agro Farm (demo)' }).click();
  await expect(form(page)).toContainText('Administrează clienții și codurile APIA (RO)');
  await expectNewName();
  await page.keyboard.press('Escape');
  await roButton(page, NEW_COMPANY).click();
  for (const [code, message] of [
    ['ABC', INVALID_CODE],
    ['RO900000001', TAKEN_CODE],
  ] as const) {
    await roCodeField(page).fill(code);
    await submit(page);
    await expectError(roCodeField(page), message);
    await expectNewName();
  }
  await page.keyboard.press('Escape');

  await openScreen(page, 'Import SHP');
  await expect(page.getByText('Alege întâi un client cu cod APIA (RO).')).toBeVisible();
  await expectNewName();
  await chooseClient(page, NEW_COMPANY);
  await newCodeField(page).press('Enter');
  await expectError(newCodeField(page), INVALID_CODE);
  await expectNewName();
  await chooseRoIdentifier(page, 'RO900000001');
  await chooseFile(page, samplePath(BRAILA));
  await expect(warnings(page)).toHaveText([/^Codul APIA \(RO\) din fișier/]);
  await chooseClient(page, 'Green Fields SRL (demo)');
  await expectNewName();

  await openScreen(page, 'Hartă');
  await expect(page.getByRole('columnheader', { name: 'Cod APIA (RO)' })).toBeVisible();
  await expect(
    page.getByPlaceholder('Caută număr, proprietar, cod APIA (RO) sau localitate'),
  ).toBeVisible();
  await tableRow(page, '001').getByRole('button').click();
  await expect(page.getByRole('complementary', { name: 'Detalii' })).toContainText('Cod APIA (RO)');
  await expectNewName();
  for (const screen of ['Panou general', 'Detalii parcelă', 'Asigurări'] as const) {
    await openScreen(page, screen);
    await expect(page.getByRole('heading', { name: screen, level: 1 })).toBeVisible();
    await expectNewName();
  }
});
