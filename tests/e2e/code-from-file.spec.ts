/** Story 4.8: the APIA code of a client without one comes from the file. */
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
  INVALID_CODE,
  NEW_COMPANY,
  shareWithCompanyUser,
  storeTwoCodes,
} from './support/apiaCode';
import { expectError, openScreen, storedData } from './support/clients';
import {
  addCodeButton,
  chooseFile,
  chosenCode,
  confirmButton,
  dropFiles,
  dropZone,
  expectPreview,
  fileButton,
  heldFileCount,
  holdFiles,
  importResult,
  newCodeField,
  preview,
  previewRows,
  releaseFiles,
  roField,
  samplePath,
  storedTables,
  warnings,
} from './support/import';
import { stubTiles, switchAccount } from './support/map';

const COMPANY = 'Agro Farm SRL (demo)';
const IALOMITA = 'demo-ialomita-stereo70.zip';
const BRAILA = 'demo-braila-apia.zip';
const NEW_CODE = 'RO900000098';
const OTHER_NEW_CODE = 'RO900000097';
const FILLED = 'Codul APIA (RO) a fost completat din fișier. Verifică-l, apoi adaugă-l.';
/** The end of the message about a code of another client. */
const FOREIGN = /deci nu a fost completat\.$/;
const PARCEL_SIZE_M = 100;

const zip = (bytes: Uint8Array) => ({
  name: 'test.zip',
  mimeType: 'application/zip',
  buffer: Buffer.from(bytes),
});

/** A file with one complete parcel for each value of `farm_id`. */
function fileWith(...farmIds: string[]) {
  const rows = farmIds.map((farm_id, index): ShapefileRow => {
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
      attributes: { farm_id, parcel_nr: index + 1, judet: 'BR', commune: 'Însurăței' },
    };
  });
  return zip(buildShapefileZip('strat', rows));
}

async function chooseCodes(page: Page, ...farmIds: string[]) {
  await chooseFile(page, fileWith(...farmIds));
  await expect(previewRows(page)).toHaveCount(farmIds.length);
}

/** The import screen, with a new company without a code chosen. */
async function openForNewCompany(page: Page) {
  await page.goto('/clienti');
  await addCompany(page);
  await openScreen(page, 'Import SHP');
  await chooseClient(page, NEW_COMPANY);
}

const filledMessage = (page: Page) => page.getByRole('status').filter({ hasText: FILLED });
const foreignMessage = (page: Page) => page.getByRole('status').filter({ hasText: FOREIGN });

/** The field is empty, and no message tells about a code of the file. */
async function expectNoProposal(page: Page) {
  await expect(newCodeField(page)).toHaveValue('');
  await expect(filledMessage(page)).toHaveCount(0);
  await expect(foreignMessage(page)).toHaveCount(0);
}

const otherCodeWarning = (codes: string, chosen: string) =>
  `Codul APIA (RO) din fișier (${codes}) diferă de cel ales (${chosen}).`;

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
});

test('a new code of the file fills the field, and nothing is stored', async ({ page }) => {
  await openForNewCompany(page);
  const before = await storedData(page);
  await chooseCodes(page, ' ro900000098 ', ' ro900000098 ');

  await expect(newCodeField(page)).toHaveValue(NEW_CODE);
  await expect(filledMessage(page)).toHaveText(FILLED);
  await expect(foreignMessage(page)).toHaveCount(0);
  await expectDestination(page, NEW_COMPANY, 'Clientul nu are un cod', 2);
  await expect(confirmButton(page)).toBeDisabled();
  expect(await storedData(page)).toBe(before);
});

test('the proposed code is registered with the button, and the import goes to it', async ({
  page,
}) => {
  await openForNewCompany(page);
  await chooseCodes(page, NEW_CODE, NEW_CODE);
  await addCodeButton(page).click();

  await expect(chosenCode(page)).toHaveText(NEW_CODE);
  await expect(newCodeField(page)).toHaveCount(0);
  await expect(filledMessage(page)).toHaveCount(0);
  await expect(previewRows(page)).toHaveCount(2);
  // Only the one about the missing `.prj`.
  await expect(warnings(page)).toHaveText([/S-a presupus sistemul Stereo 70/]);
  await expectDestination(page, NEW_COMPANY, NEW_CODE, 2);
  await expect(acknowledgment(page)).toHaveCount(0);
  await expect(fileButton(page)).toBeFocused();
  await expect(confirmButton(page)).toBeEnabled();

  await confirmButton(page).click();
  await expect(importResult(page)).toContainText(`pentru ${NEW_CODE}.`);
  const { companies, imports, parcels, roIdentifiers } = await storedTables(page);
  const added = roIdentifiers.at(-1);
  expect(added).toMatchObject({
    code: NEW_CODE,
    owner: { kind: 'company', id: companies.at(-1)?.id },
  });
  expect(imports.at(-1)?.roIdentifierId).toBe(added?.id);
  expect(parcels.slice(-2).map(({ roIdentifierId }) => roIdentifierId)).toEqual([
    added?.id,
    added?.id,
  ]);
});

test('a changed proposal is registered, and the warning names the code of the file', async ({
  page,
}) => {
  await openForNewCompany(page);
  await chooseCodes(page, NEW_CODE);
  await newCodeField(page).fill(OTHER_NEW_CODE);
  await expect(filledMessage(page)).toHaveCount(0);
  await newCodeField(page).press('Enter');

  await expect(chosenCode(page)).toHaveText(OTHER_NEW_CODE);
  await expect(fileButton(page)).toBeFocused();
  await expect(warnings(page).last()).toHaveText(otherCodeWarning(NEW_CODE, OTHER_NEW_CODE));
  expect((await storedTables(page)).roIdentifiers.at(-1)?.code).toBe(OTHER_NEW_CODE);
});

test('blank and invalid cells beside one valid code are ignored', async ({ page }) => {
  await openForNewCompany(page);
  await chooseCodes(page, '', NEW_CODE, 'ABC');
  await expect(newCodeField(page)).toHaveValue(NEW_CODE);
});

test('a file without a code opens and leaves the field empty', async ({ page }) => {
  await openForNewCompany(page);
  await chooseFile(page, samplePath(IALOMITA));
  await expectPreview(page, IALOMITA, 4);
  await expectNoProposal(page);
  await expect(confirmButton(page)).toBeDisabled();
});

test('the next file replaces an untouched proposal', async ({ page }) => {
  await openForNewCompany(page);
  await chooseCodes(page, NEW_CODE);
  await expect(newCodeField(page)).toHaveValue(NEW_CODE);
  await chooseCodes(page, OTHER_NEW_CODE, OTHER_NEW_CODE);
  await expect(newCodeField(page)).toHaveValue(OTHER_NEW_CODE);

  await chooseFile(page, samplePath(IALOMITA));
  await expectPreview(page, IALOMITA, 4);
  await expectNoProposal(page);
});

test('a damaged file leaves the field empty', async ({ page }) => {
  await openForNewCompany(page);
  await chooseFile(page, zip(strToU8('doar text')));
  await expect(page.getByRole('alert')).toHaveText('Fișierul nu poate fi citit ca arhivă ZIP.');
  await expectNoProposal(page);
});

test('several codes propose nothing, and the warning names the others afterwards', async ({
  page,
}) => {
  await openForNewCompany(page);
  await chooseCodes(page, NEW_CODE, OTHER_NEW_CODE);
  await expectNoProposal(page);

  await newCodeField(page).fill(NEW_CODE);
  await addCodeButton(page).click();
  await expect(warnings(page).last()).toHaveText(otherCodeWarning(OTHER_NEW_CODE, NEW_CODE));
});

test('a typed text stays when a file is read', async ({ page }) => {
  await openForNewCompany(page);
  await newCodeField(page).fill('RO9');
  await chooseCodes(page, NEW_CODE);
  await expect(newCodeField(page)).toHaveValue('RO9');
  await expect(filledMessage(page)).toHaveCount(0);
});

test('an emptied field takes the code of a file, and a deleted proposal stays away while it is open', async ({
  page,
}) => {
  await openForNewCompany(page);
  await newCodeField(page).fill('RO9');
  await newCodeField(page).fill('');
  await chooseCodes(page, NEW_CODE);
  await expect(newCodeField(page)).toHaveValue(NEW_CODE);

  await newCodeField(page).fill('');
  await expectNoProposal(page);
});

for (const [name, nextCode] of [
  ['another file', OTHER_NEW_CODE],
  ['the same file again', NEW_CODE],
] as const) {
  test(`after a deleted proposal, ${name} is proposed`, async ({ page }) => {
    await openForNewCompany(page);
    await chooseCodes(page, NEW_CODE);
    await expect(newCodeField(page)).toHaveValue(NEW_CODE);
    await newCodeField(page).fill('');
    await expectNoProposal(page);

    await chooseCodes(page, nextCode);
    await expect(newCodeField(page)).toHaveValue(nextCode);
    await expect(filledMessage(page)).toHaveCount(1);
  });
}

test('a typed text cleared beside an open file lets the next file fill the field', async ({
  page,
}) => {
  await openForNewCompany(page);
  await newCodeField(page).fill('RO9');
  await chooseCodes(page, NEW_CODE);
  await expect(newCodeField(page)).toHaveValue('RO9');
  await newCodeField(page).fill('');
  await expectNoProposal(page);

  await chooseCodes(page, OTHER_NEW_CODE, OTHER_NEW_CODE);
  await expect(newCodeField(page)).toHaveValue(OTHER_NEW_CODE);
});

test('the reason for a refused empty field does not come back with a damaged second file', async ({
  page,
}) => {
  await openForNewCompany(page);
  await addCodeButton(page).click();
  await expectError(newCodeField(page), INVALID_CODE);
  await chooseCodes(page, NEW_CODE);
  await expect(newCodeField(page)).toHaveValue(NEW_CODE);

  await chooseFile(page, zip(strToU8('doar text')));
  await expect(page.getByRole('alert')).toHaveText('Fișierul nu poate fi citit ca arhivă ZIP.');
  await expectNoProposal(page);
  await expectError(newCodeField(page), '');
});

test('a refused typed text keeps its reason when a file is read', async ({ page }) => {
  await openForNewCompany(page);
  await newCodeField(page).fill('RO9');
  await addCodeButton(page).click();
  await expectError(newCodeField(page), INVALID_CODE);
  await chooseCodes(page, NEW_CODE);
  await expect(newCodeField(page)).toHaveValue('RO9');
  await expectError(newCodeField(page), INVALID_CODE);
});

test('the reason for a refused empty field goes away when a file fills it', async ({ page }) => {
  await openForNewCompany(page);
  await addCodeButton(page).click();
  await expectError(newCodeField(page), INVALID_CODE);
  await chooseCodes(page, NEW_CODE);
  await expect(newCodeField(page)).toHaveValue(NEW_CODE);
  await expectError(newCodeField(page), '');
});

test('the code is proposed for another client, whose acknowledgment stays required', async ({
  page,
}) => {
  await page.goto('/clienti');
  await addCompany(page);
  await openScreen(page, 'Import SHP');
  await chooseClient(page, COMPANY);
  await chooseCodes(page, NEW_CODE);
  await expect(newCodeField(page)).toHaveCount(0);

  await chooseClient(page, NEW_COMPANY);
  await expect(newCodeField(page)).toHaveValue(NEW_CODE);
  await expect(filledMessage(page)).toHaveCount(1);
  await addCodeButton(page).click();
  await expect(acknowledgment(page)).toBeFocused();
  await expectNeedsAcknowledgment(page, NEW_COMPANY, NEW_CODE);
});

test('a code of another company is not proposed, and the screen names its client', async ({
  page,
}) => {
  await openForNewCompany(page);
  const before = await storedData(page);
  await chooseFile(page, samplePath(BRAILA));
  await expectPreview(page, BRAILA, 5);
  await expect(newCodeField(page)).toHaveValue('');
  await expect(filledMessage(page)).toHaveCount(0);
  await expect(foreignMessage(page)).toHaveText(
    'Codul APIA (RO) din fișier (RO900000005) aparține clientului Teleorman Cereale SRL (demo), deci nu a fost completat.',
  );
  // Beside the field and not among the warnings, which the import would store.
  await expect(preview(page).getByRole('status')).toHaveCount(0);
  await expect(confirmButton(page)).toBeDisabled();
  expect(await storedData(page)).toBe(before);
});

test('a code of a farmer is not proposed, and the screen names the farmer with the CNP', async ({
  page,
}) => {
  await page.goto('/clienti');
  await addFarmer(page);
  await openScreen(page, 'Import SHP');
  await chooseClient(page, 'Fermier Test, CNP TEST-1001');
  await chooseCodes(page, 'RO900000006');
  await expect(newCodeField(page)).toHaveValue('');
  await expect(foreignMessage(page)).toHaveText(
    'Codul APIA (RO) din fișier (RO900000006) aparține clientului Ion Popescu (demo), CNP DEMO-1001, deci nu a fost completat.',
  );
});

test('a code registered while the file is read moves the focus to the file button', async ({
  page,
}) => {
  await openForNewCompany(page);
  await holdFiles(page);
  await chooseFile(page, samplePath(IALOMITA));
  await expect.poll(() => heldFileCount(page)).toBe(1);
  await newCodeField(page).fill(NEW_CODE);
  await newCodeField(page).press('Enter');
  await expect(newCodeField(page)).toHaveCount(0);
  await releaseFiles(page);
  await expectPreview(page, IALOMITA, 4);
  await expect(acknowledgment(page)).toHaveCount(0);
  await expect(fileButton(page)).toBeFocused();
});

/** The file button is disabled, and a dropped file is not read. Needs `holdFiles`. */
async function expectTakesNoFile(page: Page, hint: string) {
  await expect(fileButton(page)).toBeDisabled();
  await expect(dropZone(page).getByRole('paragraph')).toHaveText(hint);
  await dropFiles(page, dropZone(page), [samplePath(IALOMITA)]);
  await expect(page).toHaveURL('/import');
  expect(await heldFileCount(page)).toBe(0);
}

test('an administrator opens no file without a client, or between two earlier codes', async ({
  page,
}) => {
  await storeTwoCodes(page);
  await page.goto('/import');
  await holdFiles(page);
  await expectTakesNoFile(page, 'Alege întâi un client.');
  await chooseClient(page, COMPANY);
  await expect(roField(page)).toHaveValue('');
  await expectTakesNoFile(page, 'Alege întâi un cod APIA (RO) din listă.');
});

test('a company user opens no file for the own company without a code', async ({ page }) => {
  await page.goto('/clienti');
  await addCompany(page);
  await shareWithCompanyUser(page);
  await openScreen(page, 'Import SHP');
  await switchAccount(page, 'user-company');
  await holdFiles(page);
  await chooseClient(page, NEW_COMPANY);
  await expect(newCodeField(page)).toHaveCount(0);
  await expect(addCodeButton(page)).toHaveCount(0);
  await expectTakesNoFile(page, 'Alege întâi un client cu cod APIA (RO).');
});
