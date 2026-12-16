/** Story 4.4: the import is stored and shown on the map, and a new RO code on the import screen. */
import { expect, test, type Page } from '@playwright/test';
import { strToU8 } from 'fflate';
import { STORAGE_KEY } from '@/store/createAppStore';
import { buildShapefileZip, type ShapefileRow } from '../../scripts/shapefile';
import {
  addButton,
  ALL_ROWS,
  countyField,
  expectError,
  expectRows,
  expectSaved,
  form,
  openScreen,
  textField,
} from './support/clients';
import {
  addCodeButton,
  chooseFile,
  chooseRoIdentifier,
  clientField,
  confirmButton,
  expectMapFits,
  expectPreview,
  importResult,
  newCodeField,
  openImportedParcels,
  optionsOf,
  preview,
  previewTable,
  roField,
  samplePath,
  storedTables,
  warnings,
} from './support/import';
import {
  client,
  openMap,
  parcelCount,
  parcels,
  SEED,
  stubTiles,
  switchAccount,
  tableRows,
} from './support/map';

const IALOMITA = 'demo-ialomita-stereo70.zip';
const TELEORMAN = 'demo-teleorman-fara-prj.zip';
const BRAILA = 'demo-braila-apia.zip';
const COMPANY = 'Agro Farm SRL (demo)';
const IALOMITA_RESULT = `Au fost importate 4 parcele din ${IALOMITA} pentru RO900000001.`;
const PARCEL_SIZE_M = 100;

/** Two squares in Stereo 70 that no block contains, with the numbers 11 and 12. */
const WITHOUT_LOCATION = [11, 12].map((parcel_nr, index): ShapefileRow => {
  const [west, south] = [600_000 + index * 2 * PARCEL_SIZE_M, 340_000];
  const [east, north] = [west + PARCEL_SIZE_M, south + PARCEL_SIZE_M];
  return {
    ring: [
      [west, south],
      [west, north],
      [east, north],
      [east, south],
      [west, south],
    ],
    attributes: { parcel_nr },
  };
});

const problem = (page: Page) => page.getByRole('alert');
const question = (page: Page) =>
  preview(page).getByRole('group', { name: 'Completează localizarea' });
const commonCounty = (page: Page) => question(page).getByRole('combobox', { name: 'Județ' });
const commonLocality = (page: Page) => question(page).getByRole('textbox', { name: 'Localitate' });
const localityOf = (page: Page, number: number) =>
  previewTable(page).getByRole('textbox', { name: `Localitate, parcela ${String(number)}` });

async function openImport(page: Page, roCode?: string) {
  await page.goto('/import');
  if (roCode) await chooseRoIdentifier(page, roCode);
}

async function openSample(page: Page, fileName: string, count: number, roCode: string) {
  await openImport(page, roCode);
  await chooseFile(page, samplePath(fileName));
  await expectPreview(page, fileName, count);
}

async function openWithoutLocation(page: Page) {
  await openImport(page, 'RO900000001');
  await chooseFile(page, {
    name: 'test.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(buildShapefileZip('strat', WITHOUT_LOCATION)),
  });
  await expectPreview(page, 'test.zip', WITHOUT_LOCATION.length);
}

async function addNewCode(page: Page, code: string) {
  await newCodeField(page).fill(code);
  await addCodeButton(page).click();
}

const chosenRoCode = (page: Page) => roField(page).locator('option:checked');

/** The records that were added to the demo data. */
async function added(page: Page) {
  const { imports, parcels: allParcels, crops } = await storedTables(page);
  return {
    imports: imports.slice(SEED.imports.length),
    parcels: allParcels.slice(SEED.parcels.length),
    crops: crops.slice(SEED.crops.length),
  };
}

const appStorage = (page: Page) => page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);

/** Fills the real storage of the browser, so that not one more character fits. */
async function fillStorage(page: Page) {
  await page.evaluate(() => {
    let filler = '';
    for (let size = 2 ** 23; size >= 1; size /= 2) {
      try {
        localStorage.setItem('filler', filler + 'x'.repeat(size));
        filler += 'x'.repeat(size);
      } catch {
        // Too large: the next size is half of it.
      }
    }
  });
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
});

test('confirm waits for every location, and each parcel is stored with its own', async ({
  page,
}) => {
  await openWithoutLocation(page);
  await expect(confirmButton(page)).toBeDisabled();
  await commonCounty(page).selectOption('Galați');
  await expect(confirmButton(page)).toBeDisabled();
  await commonLocality(page).fill('Tecuci');
  await expect(confirmButton(page)).toBeEnabled();

  // Only spaces are no answer.
  await localityOf(page, 12).fill('   ');
  await expect(confirmButton(page)).toBeDisabled();
  await localityOf(page, 12).fill('Ianca');
  await expect(localityOf(page, 11)).toHaveValue('Tecuci');
  await confirmButton(page).click();

  await expect(importResult(page)).toHaveText(
    'Au fost importate 2 parcele din test.zip pentru RO900000001.',
  );
  expect(
    (await added(page)).parcels.map(({ number, county, locality }) => [number, county, locality]),
  ).toEqual([
    ['11', 'Galați', 'Tecuci'],
    ['12', 'Galați', 'Ianca'],
  ]);
});

test('confirm waits for the RO identifier after another client is chosen', async ({ page }) => {
  await openSample(page, IALOMITA, 4, 'RO900000001');
  await expect(confirmButton(page)).toBeEnabled();
  await clientField(page).selectOption('farmer-01');
  await expectPreview(page, IALOMITA, 4);
  await expect(confirmButton(page)).toBeDisabled();
  await roField(page).selectOption({ label: 'RO900000006' });
  await expect(confirmButton(page)).toBeEnabled();
  await confirmButton(page).click();
  await expect(importResult(page)).toContainText('pentru RO900000006.');
  expect((await added(page)).imports.map(({ roIdentifierId }) => roIdentifierId)).toEqual([
    'ro-06',
  ]);
});

test('a confirmed import is stored with its 4 parcels and replaces the preview', async ({
  page,
}) => {
  await openSample(page, IALOMITA, 4, 'RO900000001');
  const before = new Date().toISOString();
  await confirmButton(page).click();
  await expect(importResult(page)).toHaveText(IALOMITA_RESULT);
  const after = new Date().toISOString();
  await expect(preview(page)).toHaveCount(0);
  await expect(clientField(page)).toHaveValue('company-01');
  await expect(chosenRoCode(page)).toHaveText('RO900000001');

  const { imports, parcels: stored, crops } = await added(page);
  const importedAt = imports[0]?.importedAt ?? '';
  expect(importedAt).toMatch(/Z$/);
  expect(importedAt >= before && importedAt <= after).toBe(true);
  expect(imports).toEqual([
    {
      id: stored[0]?.importId,
      roIdentifierId: 'ro-01',
      fileName: IALOMITA,
      importedAt,
      importedByUserId: 'user-admin',
      crsSource: 'prj',
      warnings: [],
    },
  ]);
  expect(
    stored.map(({ number, roIdentifierId, originalAttributes, geometryModified }) => [
      number,
      roIdentifierId,
      originalAttributes['NR_PARC'],
      geometryModified,
    ]),
  ).toEqual(['1', '2', '3', '4'].map((number) => [number, 'ro-01', `D${number}`, null]));
  expect(stored.every(({ geometryOriginal }) => geometryOriginal.type === 'Polygon')).toBe(true);
  expect(crops).toEqual([]);
});

test('a double click stores one import and stays on the screen', async ({ page }) => {
  await openSample(page, IALOMITA, 4, 'RO900000001');
  await confirmButton(page).dblclick();
  await expect(importResult(page)).toHaveText(IALOMITA_RESULT);
  await expect(page).toHaveURL('/import');
  const { imports, parcels: stored } = await added(page);
  expect(imports).toHaveLength(1);
  expect(stored).toHaveLength(4);
});

test('a company user imports for the own company', async ({ page }) => {
  await page.goto('/import');
  await switchAccount(page, 'user-company');
  await chooseRoIdentifier(page, 'RO900000002');
  await chooseFile(page, samplePath(IALOMITA));
  await expectPreview(page, IALOMITA, 4);
  await confirmButton(page).click();
  await expect(importResult(page)).toContainText('pentru RO900000002.');
  expect((await added(page)).imports.map((record) => record.importedByUserId)).toEqual([
    'user-company',
  ]);
  await openImportedParcels(page);
  await expect(parcelCount(page)).toHaveText('8 parcele vizibile');
  await expect(tableRows(page)).toHaveCount(8);
});

test('the next file replaces the result and keeps the client and the RO identifier', async ({
  page,
}) => {
  await openSample(page, IALOMITA, 4, 'RO900000001');
  await confirmButton(page).click();
  await expect(importResult(page)).toBeVisible();

  await chooseFile(page, samplePath(TELEORMAN));
  await expectPreview(page, TELEORMAN, 3);
  await expect(importResult(page)).toHaveCount(0);
  await expect(clientField(page)).toHaveValue('company-01');
  await expect(chosenRoCode(page)).toHaveText('RO900000001');
  await expect(confirmButton(page)).toBeEnabled();
});

test('a damaged next file also replaces the result', async ({ page }) => {
  await openSample(page, IALOMITA, 4, 'RO900000001');
  await confirmButton(page).click();
  await expect(importResult(page)).toBeVisible();
  await chooseFile(page, {
    name: 'test.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(strToU8('doar text')),
  });
  await expect(problem(page)).toHaveText('Fișierul nu poate fi citit ca arhivă ZIP.');
  await expect(importResult(page)).toHaveCount(0);
});

test('the same file can be imported again, with a warning about its numbers', async ({ page }) => {
  await openSample(page, IALOMITA, 4, 'RO900000001');
  await confirmButton(page).click();
  await expect(importResult(page)).toBeVisible();
  await chooseFile(page, samplePath(IALOMITA));
  await expectPreview(page, IALOMITA, 4);
  const known = '4 parcele din fișier au numere care există deja la acest identificator RO.';
  await expect(warnings(page)).toHaveText([known]);
  await confirmButton(page).click();
  await expect(importResult(page)).toHaveText(IALOMITA_RESULT);

  const { imports, parcels: stored } = await added(page);
  expect(imports.map((record) => record.warnings)).toEqual([[], [known]]);
  expect(stored).toHaveLength(8);
  expect(new Set(stored.map(({ importId }) => importId)).size).toBe(2);
});

test('an import with a warning stores the warning and the crops', async ({ page }) => {
  await openSample(page, BRAILA, 5, 'RO900000001');
  const shown = await warnings(page).allTextContents();
  expect(shown).toEqual(['Codul RO din fișier (RO900000005) diferă de cel ales (RO900000001).']);
  await confirmButton(page).click();
  await expect(importResult(page)).toBeVisible();

  const { imports, parcels: stored, crops } = await added(page);
  expect(imports.map((record) => record.warnings)).toEqual([shown]);
  expect(stored.map(({ number }) => number)).toEqual(['101', '102', '103', '104', '105']);
  expect(crops.map(({ parcelId }) => parcelId)).toEqual(stored.map(({ id }) => id));
  expect(crops.map(({ type, seasonYear, kind }) => [type, seasonYear, kind])).toEqual(
    ['wheat', 'twoRowBarley', 'corn', 'fodder', 'uncultivated'].map((type) => [type, 2026, 'main']),
  );
});

test('the link turns the parcels on and fits the map to the new ones', async ({ page }) => {
  await openMap(page);
  await parcels(page).uncheck();
  await openScreen(page, 'Import SHP');
  await clientField(page).selectOption('company-01');
  await addNewCode(page, 'RO900000099');
  await chooseFile(page, samplePath(IALOMITA));
  await expectPreview(page, IALOMITA, 4);
  await confirmButton(page).click();

  await openImportedParcels(page);
  await expect(parcels(page)).toBeChecked();
  await expect(client(page, 'RO900000099')).toHaveAttribute('aria-current', 'true');
  await expect(parcelCount(page)).toHaveText('4 parcele vizibile');
  await expect(tableRows(page).getByRole('button')).toHaveText(['1', '2', '3', '4']);
  await expectMapFits(
    page,
    (await added(page)).parcels.map(({ geometryOriginal }) => geometryOriginal),
  );
});

test('the result and the link keep the RO identifier of the import', async ({ page }) => {
  await openSample(page, IALOMITA, 4, 'RO900000002');
  await confirmButton(page).click();
  await chooseRoIdentifier(page, 'RO900000006');
  await expect(importResult(page)).toContainText('pentru RO900000002.');
  await openImportedParcels(page);
  await expect(client(page, 'RO900000002')).toHaveAttribute('aria-current', 'true');
  await expect(tableRows(page)).toHaveCount(8);
  await expect(tableRows(page).filter({ hasText: 'RO900000002' })).toHaveCount(8);
});

test('a full storage keeps the earlier data and the preview, until there is space', async ({
  page,
}) => {
  await openWithoutLocation(page);
  // The earlier saved change.
  await addNewCode(page, 'RO900000098');
  await expect(chosenRoCode(page)).toHaveText('RO900000098');
  await commonCounty(page).selectOption('Galați');
  await commonLocality(page).fill('Tecuci');
  await localityOf(page, 12).fill('Ianca');
  const before = await appStorage(page);

  await fillStorage(page);
  await confirmButton(page).click();
  await expect(problem(page)).toContainText('Nu s-a salvat nimic din acest import');
  expect(await appStorage(page)).toBe(before);
  await expect(importResult(page)).toHaveCount(0);
  await expect(commonLocality(page)).toHaveValue('Tecuci');
  await expect(localityOf(page, 11)).toHaveValue('Tecuci');
  await expect(localityOf(page, 12)).toHaveValue('Ianca');

  await page.evaluate(() => {
    localStorage.removeItem('filler');
  });
  await confirmButton(page).click();
  await expect(importResult(page)).toContainText('pentru RO900000098.');
  await expect(problem(page)).toHaveCount(0);
  const { imports, parcels: stored } = await added(page);
  expect(imports).toHaveLength(1);
  expect(stored.map(({ locality }) => locality)).toEqual(['Tecuci', 'Ianca']);
});

test('after a refused import, the other screens show the earlier data', async ({ page }) => {
  await openSample(page, IALOMITA, 4, 'RO900000001');
  await addNewCode(page, 'RO900000098');
  await fillStorage(page);
  await confirmButton(page).click();
  await expect(problem(page)).toContainText('Nu s-a salvat nimic din acest import');
  await openScreen(page, 'Clienți');
  await expectRows(page, [
    ...ALL_ROWS.slice(0, 4),
    'RO900000098 | 0 parcele',
    ...ALL_ROWS.slice(4),
  ]);
});

test('a new RO code is stored at once and chosen, without an import', async ({ page }) => {
  await openImport(page);
  await expect(newCodeField(page)).toHaveCount(0);
  await clientField(page).selectOption({ label: COMPANY });
  await addNewCode(page, 'RO900000098');
  await expect(chosenRoCode(page)).toHaveText('RO900000098');
  await expect(newCodeField(page)).toHaveValue('');

  await openScreen(page, 'Clienți');
  await expectRows(page, [
    ...ALL_ROWS.slice(0, 4),
    'RO900000098 | 0 parcele',
    ...ALL_ROWS.slice(4),
  ]);
});

test('a new RO code for the same client keeps the open preview', async ({ page }) => {
  await openSample(page, IALOMITA, 4, 'RO900000001');
  await addNewCode(page, 'RO900000097');
  await expect(chosenRoCode(page)).toHaveText('RO900000097');
  await expectPreview(page, IALOMITA, 4);
  await expect(confirmButton(page)).toBeEnabled();
});

test('a new RO code of a farmer is corrected', async ({ page }) => {
  await openImport(page);
  await clientField(page).selectOption('farmer-02');
  await newCodeField(page).fill(' ro900000096 ');
  await newCodeField(page).press('Enter');
  await expect(chosenRoCode(page)).toHaveText('RO900000096');
  expect((await storedTables(page)).roIdentifiers.at(-1)).toMatchObject({
    code: 'RO900000096',
    owner: { kind: 'farmer', id: 'farmer-02' },
  });
});

test('only an administrator is told to enter the first code of a client', async ({ page }) => {
  const name = 'Companie Test SRL';
  await page.goto('/clienti');
  await addButton(page, 'companie').click();
  await textField(page, 'Nume').fill(name);
  await textField(page, 'CUI').fill('TEST-0001');
  await countyField(page).selectOption('Dolj');
  await expectSaved(page);
  await page.getByRole('button', { name: 'Modifică accesul: Mihai Agro Farm (demo)' }).click();
  await form(page).getByRole('checkbox', { name, exact: true }).check();
  await expectSaved(page);

  await openScreen(page, 'Import SHP');
  await clientField(page).selectOption({ label: name });
  await expect(page.getByRole('status')).toHaveText(
    'Clientul ales nu are niciun identificator RO. Adaugă mai jos un cod, ca să poți importa un fișier pentru el.',
  );
  await expect(newCodeField(page)).toBeVisible();

  await switchAccount(page, 'user-company');
  await clientField(page).selectOption({ label: name });
  await expect(page.getByRole('status')).toHaveText(
    'Clientul ales nu are niciun identificator RO, deci nu se poate importa un fișier pentru el.',
  );
  await expect(newCodeField(page)).toHaveCount(0);
});

test('a bad RO code is refused with the reason, until it is changed', async ({ page }) => {
  const taken = 'Codul RO este deja înregistrat.';
  const invalid = 'Scrie RO și nouă cifre, de exemplu RO900000099.';
  await openImport(page);
  // The state is stored on the first change.
  await switchAccount(page, 'user-company');
  await switchAccount(page, 'user-admin');
  const before = await appStorage(page);
  await clientField(page).selectOption('farmer-02');

  for (const [code, message] of [
    ['RO900000001', taken],
    ['ro900000001', taken],
    ['ABC', invalid],
    ['', invalid],
  ] as const) {
    await addNewCode(page, code);
    await expectError(newCodeField(page), message);
    await expect(newCodeField(page)).toHaveValue(code);
    await expect(roField(page)).toHaveValue('');
    await newCodeField(page).fill('RO9');
    await expectError(newCodeField(page), '');
  }
  expect(await appStorage(page)).toBe(before);
});

test('another client gets an empty field for a new code, without a message', async ({ page }) => {
  await openImport(page);
  await clientField(page).selectOption('company-01');
  await addNewCode(page, 'ABC');
  await expectError(newCodeField(page), 'Scrie RO și nouă cifre, de exemplu RO900000099.');
  await clientField(page).selectOption('farmer-02');
  await expect(newCodeField(page)).toHaveValue('');
  await expectError(newCodeField(page), '');
});

test('a company user gets the own codes and no field for a new one', async ({ page }) => {
  await openImport(page);
  await switchAccount(page, 'user-company');
  await clientField(page).selectOption('company-01');
  await expect(optionsOf(roField(page))).toHaveText(['RO900000001', 'RO900000002']);
  await expect(newCodeField(page)).toHaveCount(0);
  await expect(addCodeButton(page)).toHaveCount(0);
});
