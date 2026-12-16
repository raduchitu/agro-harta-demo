/** Story 4.5: the history of imports on the import screen. */
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { formatDateTime } from '@/lib/format';
import { addCompany, NEW_COMPANY, storeTwoCodes } from './support/apiaCode';
import { expectSaved, form, openScreen } from './support/clients';
import {
  chooseFile,
  chooseRoIdentifier,
  confirmButton,
  expectPreview,
  fillStorage,
  importResult,
  preview,
  resetDemoData,
  samplePath,
  storedTables,
} from './support/import';
import { stubTiles, switchAccount } from './support/map';

const IALOMITA = 'demo-ialomita-stereo70.zip';
const TELEORMAN = 'demo-teleorman-fara-prj.zip';
const COMPANY = 'Agro Farm SRL (demo)';
const OTHER_CLIENTS = [
  'Green Fields SRL (demo)',
  'Terra Dobrogea SRL (demo)',
  'Teleorman Cereale SRL (demo)',
  'Ion Popescu (demo)',
  'Maria Ionescu (demo)',
  'Vasile Dumitru (demo)',
];
const ADMIN_USER = 'Ana Broker (demo)';
const COMPANY_USER = 'Mihai Agro Farm (demo)';
const NO_VALUE = '–';

const FIRST_FILE = 'parcele_RO900000001_demo.zip';
const SECOND_FILE = 'parcele_RO900000001_2_demo.zip';
const FARMER_FILE = 'parcele_RO900000006_demo.zip';
/** Newest first. */
const DEMO_FILES = [
  'parcele_RO900000008_demo.zip',
  'parcele_RO900000007_demo.zip',
  FARMER_FILE,
  'parcele_RO900000005_demo.zip',
  'parcele_RO900000004_demo.zip',
  'parcele_RO900000003_demo.zip',
  SECOND_FILE,
  FIRST_FILE,
];

const COLUMNS = [
  'Fișier',
  'Client',
  'Cod APIA (RO)',
  'Utilizator',
  'Data',
  'Parcele',
  'Avertismente',
] as const;
type Column = (typeof COLUMNS)[number];

const history = (page: Page) => page.getByRole('region', { name: 'Istoricul importurilor' });
/** The rows of imports, without the column names. */
const rows = (page: Page) => history(page).locator('tbody').getByRole('row');
const rowOf = (page: Page, fileName: string) =>
  rows(page).filter({ has: page.getByRole('cell', { name: fileName, exact: true }) });
const cellsOf = (page: Page, column: Column) =>
  rows(page).locator(`td:nth-child(${String(COLUMNS.indexOf(column) + 1)})`);
const warningsOf = (page: Page, row: number) => rows(page).nth(row).getByRole('listitem');

const expectFiles = (page: Page, files: string[]) =>
  expect(cellsOf(page, 'Fișier')).toHaveText(files);

async function importSample(page: Page, fileName: string, count: number) {
  await chooseFile(page, samplePath(fileName));
  await expectPreview(page, fileName, count);
  await confirmButton(page).click();
  await expect(importResult(page)).toContainText(fileName);
}

async function openImport(page: Page, roCode: string) {
  await page.goto('/import');
  await chooseRoIdentifier(page, roCode);
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
});

test('an administrator sees all imports, newest first', async ({ page }) => {
  await page.goto('/import');
  await expect(history(page).getByRole('columnheader')).toHaveText([...COLUMNS]);
  await expectFiles(page, DEMO_FILES);
});

test('a company user sees only the imports of the own company', async ({ page }) => {
  await page.goto('/import');
  await expect(rows(page)).toHaveCount(DEMO_FILES.length);
  await switchAccount(page, 'user-company');
  await expectFiles(page, [SECOND_FILE, FIRST_FILE]);
  await expect(cellsOf(page, 'Client')).toHaveText([COMPANY, COMPANY]);
  for (const name of OTHER_CLIENTS) {
    await expect(page.getByRole('main').getByText(name)).toHaveCount(0);
  }
});

test('a new import is at once the first row, below the preview and the result', async ({
  page,
}) => {
  await openImport(page, 'RO900000001');
  await chooseFile(page, samplePath(IALOMITA));
  await expectPreview(page, IALOMITA, 4);
  const expectHistoryBelow = async (element: ReturnType<typeof preview>) => {
    const above = await element.boundingBox();
    const below = await history(page).boundingBox();
    if (!above || !below) throw new Error('Not visible');
    expect(below.y).toBeGreaterThanOrEqual(above.y + above.height);
  };
  await expectFiles(page, DEMO_FILES);
  await expectHistoryBelow(preview(page));

  await confirmButton(page).click();
  await expect(importResult(page)).toBeVisible();
  await expectFiles(page, [IALOMITA, ...DEMO_FILES]);
  await expectHistoryBelow(importResult(page));
  await expect(cellsOf(page, 'Parcele').first()).toHaveText('4');
  await expect(cellsOf(page, 'Utilizator').first()).toHaveText(ADMIN_USER);
});

test('a second import of the same file has its own row with its own parcels', async ({ page }) => {
  await openImport(page, 'RO900000001');
  await importSample(page, IALOMITA, 4);
  await importSample(page, IALOMITA, 4);
  await expectFiles(page, [IALOMITA, IALOMITA, ...DEMO_FILES]);
  await expect(warningsOf(page, 0)).toHaveText([
    '4 parcele din fișier au numere care există deja la acest cod APIA (RO).',
  ]);
  await expect(cellsOf(page, 'Avertismente').nth(1)).toHaveText(NO_VALUE);
  await expect(cellsOf(page, 'Parcele').nth(0)).toHaveText('4');
  await expect(cellsOf(page, 'Parcele').nth(1)).toHaveText('4');
});

test('an import that the full storage refuses adds no row', async ({ page }) => {
  await openImport(page, 'RO900000001');
  await importSample(page, IALOMITA, 4);
  await chooseFile(page, samplePath(TELEORMAN));
  await expectPreview(page, TELEORMAN, 3);
  await expect(rows(page)).toHaveCount(DEMO_FILES.length + 1);
  const before = await rows(page).allTextContents();

  await fillStorage(page);
  await confirmButton(page).click();
  await expect(page.getByRole('alert')).toContainText('Nu s-a salvat nimic din acest import');
  await expect(preview(page)).toBeVisible();
  await expect(rows(page)).toHaveText(before);
});

test('a data reset brings back the demo imports', async ({ page }) => {
  await openImport(page, 'RO900000001');
  await importSample(page, IALOMITA, 4);
  await expect(rows(page)).toHaveCount(DEMO_FILES.length + 1);
  await resetDemoData(page);
  await expectFiles(page, DEMO_FILES);
});

test('a user whose clients have no import reads so', async ({ page }) => {
  await page.goto('/clienti');
  await addCompany(page);
  await page
    .getByRole('button', { name: `Modifică accesul: ${COMPANY_USER}`, exact: true })
    .click();
  for (const name of [COMPANY, NEW_COMPANY]) {
    await form(page).getByRole('checkbox', { name, exact: true }).click();
  }
  await expectSaved(page);
  await switchAccount(page, 'user-company');
  await openScreen(page, 'Import SHP');
  await expect(history(page)).toContainText('Nu există niciun import pentru clienții tăi.');
  await expect(history(page).getByRole('row')).toHaveCount(0);
});

test('a row shows the file, client, code, user, date, parcels and no warnings', async ({
  page,
}) => {
  await page.goto('/import');
  // The browser stores the demo data, with its dates, at the first change.
  await switchAccount(page, 'user-company');
  const { imports } = await storedTables(page);
  const record = imports.find(({ fileName }) => fileName === SECOND_FILE);
  if (!record) throw new Error(`No import of ${SECOND_FILE}`);
  await expect(rowOf(page, SECOND_FILE).getByRole('cell')).toHaveText([
    SECOND_FILE,
    COMPANY,
    'RO900000001',
    COMPANY_USER,
    formatDateTime(record.importedAt),
    '4',
    NO_VALUE,
  ]);
});

test('the import of a farmer shows the name without the CNP', async ({ page }) => {
  await page.goto('/import');
  const cells = rowOf(page, FARMER_FILE).getByRole('cell');
  await expect(cells.nth(1)).toHaveText('Ion Popescu (demo)');
  await expect(cells.nth(2)).toHaveText('RO900000006');
  await expect(history(page)).not.toContainText(/CNP|DEMO-/);
});

test('each demo import shows its own number of parcels', async ({ page }) => {
  await page.goto('/import');
  await expect(cellsOf(page, 'Parcele')).toHaveText(['2', '5', '4', '6', '7', '6', '4', '6']);
});

test('a company user reads which other user imported a file', async ({ page }) => {
  await page.goto('/import');
  await switchAccount(page, 'user-company');
  await expect(rowOf(page, FIRST_FILE).getByRole('cell').nth(3)).toHaveText(ADMIN_USER);
});

test('every warning of an import shows in full, also after a reload', async ({ page }) => {
  await openImport(page, 'RO900000005');
  await importSample(page, TELEORMAN, 3);
  await importSample(page, TELEORMAN, 3);
  const assumed =
    'Arhiva nu conține un fișier .prj. S-a presupus sistemul Stereo 70. Verifică pe hartă poziția parcelelor.';
  const known = '3 parcele din fișier au numere care există deja la acest cod APIA (RO).';
  const expectWarnings = async () => {
    await expectFiles(page, [TELEORMAN, TELEORMAN, ...DEMO_FILES]);
    await expect(warningsOf(page, 0)).toHaveText([assumed, known]);
    await expect(warningsOf(page, 1)).toHaveText([assumed]);
  };
  await expectWarnings();
  await page.reload();
  await expectWarnings();
});

test('a long file name wraps, and the screen keeps its width', async ({ page }) => {
  // Wide letters, so that the name on one line is wider than the screen.
  const name = `${'M'.repeat(188)}.zip`;
  await openImport(page, 'RO900000001');
  await chooseFile(page, {
    name,
    mimeType: 'application/zip',
    buffer: await readFile(samplePath(IALOMITA)),
  });
  await expectPreview(page, name, 4);
  await confirmButton(page).click();
  await expect(importResult(page)).toBeVisible();
  // Only the history shows the name after a reload.
  await page.reload();
  await expectFiles(page, [name, ...DEMO_FILES]);

  const screen = page.getByRole('heading', { name: 'Import SHP' }).locator('..');
  const { overflow, scrollWidth, clientWidth } = await screen.evaluate((element) => ({
    overflow: getComputedStyle(element).overflowX,
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }));
  expect(overflow).toBe('auto');
  expect(scrollWidth).toBe(clientWidth);
});

test('each import of a client with two earlier codes shows its own code', async ({ page }) => {
  await storeTwoCodes(page);
  await page.goto('/import');
  for (const code of ['RO900000002', 'RO900000001']) {
    const cells = rowOf(page, `parcele_${code}_demo.zip`).getByRole('cell');
    await expect(cells.nth(1)).toHaveText(COMPANY);
    await expect(cells.nth(2)).toHaveText(code);
  }
});
