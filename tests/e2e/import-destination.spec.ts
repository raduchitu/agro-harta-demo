/** Story 4.7: the destination of an import, its acknowledgment, and the focus after a first code. */
import { expect, test, type Page } from '@playwright/test';
import { strToU8 } from 'fflate';
import { buildShapefileZip, type ShapefileRow } from '../../scripts/shapefile';
import {
  acknowledgment,
  addCompany,
  addFarmer,
  chooseClient,
  expectDestination,
  expectNeedsAcknowledgment,
  NEW_COMPANY,
  storeTwoCodes,
} from './support/apiaCode';
import { openScreen } from './support/clients';
import {
  chooseFile,
  chooseRoIdentifier,
  clientField,
  confirmButton,
  expectPreview,
  fileButton,
  heldFileCount,
  holdFiles,
  importResult,
  newCodeField,
  preview,
  previewTable,
  releaseFiles,
  roField,
  samplePath,
  storedTables,
  warnings,
} from './support/import';
import { stubTiles } from './support/map';

const COMPANY = 'Agro Farm SRL (demo)';
const OTHER_COMPANY = 'Green Fields SRL (demo)';
const FARMER_NAME = 'Ion Popescu (demo)';
const FARMER = `${FARMER_NAME}, CNP DEMO-1001`;
const IALOMITA = 'demo-ialomita-stereo70.zip';
const TELEORMAN = 'demo-teleorman-fara-prj.zip';
const BRAILA = 'demo-braila-apia.zip';
const NEW_CODE = 'RO900000098';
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

const zip = (bytes: Uint8Array) => ({
  name: 'test.zip',
  mimeType: 'application/zip',
  buffer: Buffer.from(bytes),
});

async function openSample(page: Page, client: string, fileName = IALOMITA, count = 4) {
  await page.goto('/import');
  await chooseClient(page, client);
  await chooseFile(page, samplePath(fileName));
  await expectPreview(page, fileName, count);
}

/** The import screen, after a new company without a code was saved. */
async function openWithNewCompany(page: Page) {
  await page.goto('/clienti');
  await addCompany(page);
  await openScreen(page, 'Import SHP');
}

async function registerCode(page: Page) {
  await newCodeField(page).fill(NEW_CODE);
  await newCodeField(page).press('Enter');
  await expect(newCodeField(page)).toHaveCount(0);
}

const lastImport = async (page: Page) => (await storedTables(page)).imports.at(-1);

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
});

test('the destination is plain text directly above the confirmation', async ({ page }) => {
  await openSample(page, COMPANY);
  await expectDestination(page, COMPANY, 'RO900000001', 4);
  await expect(acknowledgment(page)).toHaveCount(0);
  await expect(confirmButton(page)).toBeEnabled();
  await expect(warnings(page)).toHaveCount(0);
  await expect(preview(page).getByRole('heading')).toHaveCount(1);

  await chooseClient(page, FARMER);
  const edges = async (locator: ReturnType<typeof confirmButton>) => {
    const box = await locator.boundingBox();
    if (!box) throw new Error('The element is not visible');
    return { top: box.y, bottom: box.y + box.height };
  };
  const destination = await edges(preview(page).locator('dl'));
  expect((await edges(acknowledgment(page))).bottom).toBeLessThan(destination.top);
  expect(destination.bottom).toBeLessThan((await edges(confirmButton(page))).top);
  // Nothing is between the two.
  await expect(
    preview(page)
      .locator('dl + div')
      .getByRole('button', { name: 'Importă parcelele', exact: true }),
  ).toBeVisible();
});

test('the destination tells two farmers with the same name apart by the CNP', async ({ page }) => {
  await page.goto('/clienti');
  await addFarmer(page, FARMER_NAME, 'DEMO-1099');
  await openScreen(page, 'Import SHP');
  await chooseClient(page, FARMER);
  await chooseFile(page, samplePath(IALOMITA));
  await expectDestination(page, FARMER, 'RO900000006', 4);
  await chooseClient(page, `${FARMER_NAME}, CNP DEMO-1099`);
  await expectDestination(page, `${FARMER_NAME}, CNP DEMO-1099`, 'Clientul nu are un cod', 4);
});

test('without a client, the preview stays and nothing can be confirmed', async ({ page }) => {
  await openSample(page, COMPANY);
  await clientField(page).selectOption({ label: 'Alege' });
  await expectPreview(page, IALOMITA, 4);
  await expectDestination(page, 'Niciun client ales', 'Niciun cod ales', 4);
  await expect(acknowledgment(page)).toHaveCount(0);
  await expect(confirmButton(page)).toBeDisabled();
});

test('a first code during a preview needs an acknowledgment, which has the focus', async ({
  page,
}) => {
  await openWithNewCompany(page);
  await chooseClient(page, COMPANY);
  await chooseFile(page, samplePath(IALOMITA));
  await expectPreview(page, IALOMITA, 4);

  await chooseClient(page, NEW_COMPANY);
  await expectDestination(page, NEW_COMPANY, 'Clientul nu are un cod', 4);
  await expect(acknowledgment(page)).toHaveCount(0);
  await expect(confirmButton(page)).toBeDisabled();

  await registerCode(page);
  await expect(acknowledgment(page)).toBeFocused();
  await expectPreview(page, IALOMITA, 4);
  await expectDestination(page, NEW_COMPANY, NEW_CODE, 4);
  await expectNeedsAcknowledgment(page, NEW_COMPANY, NEW_CODE);
  await page.keyboard.press('Space');
  await expect(confirmButton(page)).toBeEnabled();
});

test.describe('a first code while a file is read', () => {
  test.beforeEach(async ({ page }) => {
    await openWithNewCompany(page);
    await chooseClient(page, COMPANY);
    await holdFiles(page);
  });

  async function registerWhileReading(page: Page) {
    await expect.poll(() => heldFileCount(page)).toBe(1);
    await chooseClient(page, NEW_COMPANY);
    await registerCode(page);
    await expect(fileButton(page)).toBeDisabled();
  }

  test('moves the focus to the acknowledgment when the preview is there', async ({ page }) => {
    await chooseFile(page, samplePath(IALOMITA));
    await registerWhileReading(page);
    await releaseFiles(page);
    await expectPreview(page, IALOMITA, 4);
    await expect(acknowledgment(page)).toBeFocused();
    await expectNeedsAcknowledgment(page, NEW_COMPANY, NEW_CODE);
  });

  test('leaves the focus where the user has moved it', async ({ page }) => {
    await chooseFile(page, samplePath(IALOMITA));
    await registerWhileReading(page);
    await clientField(page).focus();
    await releaseFiles(page);
    await expectPreview(page, IALOMITA, 4);
    await expect(clientField(page)).toBeFocused();
  });

  test('moves the focus to the file button when the file is damaged', async ({ page }) => {
    await chooseFile(page, zip(strToU8('doar text')));
    await registerWhileReading(page);
    await releaseFiles(page);
    await expect(page.getByRole('alert')).toHaveText('Fișierul nu poate fi citit ca arhivă ZIP.');
    await expect(fileButton(page)).toBeFocused();
  });
});

test('another client keeps the preview and the answers, and gets the import after the tick', async ({
  page,
}) => {
  await page.goto('/import');
  await chooseClient(page, COMPANY);
  await chooseFile(page, zip(buildShapefileZip('strat', WITHOUT_LOCATION)));
  await expectPreview(page, 'test.zip', 2);
  const question = preview(page).getByRole('group', { name: 'Completează localizarea' });
  const localityOf = (number: string) =>
    previewTable(page).getByRole('textbox', { name: `Localitate, parcela ${number}` });
  await question.getByRole('combobox', { name: 'Județ' }).selectOption('Galați');
  await question.getByRole('textbox', { name: 'Localitate' }).fill('Tecuci');
  await localityOf('12').fill('Ianca');

  await chooseClient(page, FARMER);
  await expectPreview(page, 'test.zip', 2);
  await expect(question.getByRole('combobox', { name: 'Județ' })).toHaveValue('Galați');
  await expect(localityOf('11')).toHaveValue('Tecuci');
  await expect(localityOf('12')).toHaveValue('Ianca');
  await expectDestination(page, FARMER, 'RO900000006', 2);
  await expectNeedsAcknowledgment(page, FARMER_NAME, 'RO900000006');
  await acknowledgment(page).check();
  await confirmButton(page).click();

  await expect(importResult(page)).toContainText('pentru RO900000006.');
  const { parcels } = await storedTables(page);
  expect(
    parcels
      .slice(-2)
      .map(({ roIdentifierId, county, locality }) => [roIdentifierId, county, locality]),
  ).toEqual([
    ['ro-06', 'Galați', 'Tecuci'],
    ['ro-06', 'Galați', 'Ianca'],
  ]);
  expect((await lastImport(page))?.roIdentifierId).toBe('ro-06');
});

test('a third client needs the acknowledgment again, the first client none', async ({ page }) => {
  await openSample(page, COMPANY);
  await chooseClient(page, FARMER);
  await acknowledgment(page).check();
  await expect(confirmButton(page)).toBeEnabled();

  await chooseClient(page, OTHER_COMPANY);
  await expectNeedsAcknowledgment(page, OTHER_COMPANY, 'RO900000003');
  // The earlier tick does not come back.
  await chooseClient(page, FARMER);
  await expectNeedsAcknowledgment(page, FARMER_NAME, 'RO900000006');

  await chooseClient(page, COMPANY);
  await expectDestination(page, COMPANY, 'RO900000001', 4);
  await expect(acknowledgment(page)).toHaveCount(0);
  await expect(confirmButton(page)).toBeEnabled();
});

test('a client with two earlier codes needs a choice, and each code its own acknowledgment', async ({
  page,
}) => {
  await storeTwoCodes(page);
  await openSample(page, OTHER_COMPANY);
  await chooseClient(page, COMPANY);
  await expectDestination(page, COMPANY, 'Niciun cod ales', 4);
  await expect(acknowledgment(page)).toHaveCount(0);
  await expect(confirmButton(page)).toBeDisabled();

  await roField(page).selectOption({ label: 'RO900000001' });
  await expectNeedsAcknowledgment(page, COMPANY, 'RO900000001');
  await acknowledgment(page).check();
  await expect(confirmButton(page)).toBeEnabled();
  await roField(page).selectOption({ label: 'RO900000002' });
  await expectNeedsAcknowledgment(page, COMPANY, 'RO900000002');
});

test('between two earlier codes of the first client, no acknowledgment is needed', async ({
  page,
}) => {
  await storeTwoCodes(page);
  await page.goto('/import');
  await chooseRoIdentifier(page, 'RO900000001');
  await chooseFile(page, samplePath(IALOMITA));
  await expectPreview(page, IALOMITA, 4);
  await roField(page).selectOption({ label: 'RO900000002' });
  await expectDestination(page, COMPANY, 'RO900000002', 4);
  await expect(acknowledgment(page)).toHaveCount(0);
  await expect(confirmButton(page)).toBeEnabled();
});

test('another client chosen while the file is read needs the acknowledgment', async ({ page }) => {
  await page.goto('/import');
  await chooseClient(page, COMPANY);
  await holdFiles(page);
  await chooseFile(page, samplePath(IALOMITA));
  await expect.poll(() => heldFileCount(page)).toBe(1);
  await chooseClient(page, FARMER);
  await releaseFiles(page);
  await expectPreview(page, IALOMITA, 4);
  await expectDestination(page, FARMER, 'RO900000006', 4);
  await expectNeedsAcknowledgment(page, FARMER_NAME, 'RO900000006');
});

test('the next file belongs to the client chosen now, so it needs no acknowledgment', async ({
  page,
}) => {
  await openSample(page, COMPANY);
  await chooseClient(page, FARMER);
  await expect(acknowledgment(page)).toBeVisible();
  await chooseFile(page, samplePath(TELEORMAN));
  await expectPreview(page, TELEORMAN, 3);
  await expectDestination(page, FARMER, 'RO900000006', 3);
  await expect(acknowledgment(page)).toHaveCount(0);
  await expect(confirmButton(page)).toBeEnabled();
});

test('the warning about another code stands beside the acknowledgment and is stored', async ({
  page,
}) => {
  await openSample(page, 'Teleorman Cereale SRL (demo)', BRAILA, 5);
  await expect(warnings(page)).toHaveCount(0);
  await chooseClient(page, FARMER);
  const warning = 'Codul APIA (RO) din fișier (RO900000005) diferă de cel ales (RO900000006).';
  await expect(warnings(page)).toHaveText([warning]);
  await expectNeedsAcknowledgment(page, FARMER_NAME, 'RO900000006');
  await acknowledgment(page).check();
  await confirmButton(page).click();
  await expect(importResult(page)).toBeVisible();
  expect(await lastImport(page)).toMatchObject({ roIdentifierId: 'ro-06', warnings: [warning] });
});
