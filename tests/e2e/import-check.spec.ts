/** Story 4.6: the location and the crop of each parcel in the preview, and the warnings about them. */
import { expect, test, type Page } from '@playwright/test';
import { wgs84ToStereo70 } from '@/gis/projection';
import { buildShapefileZip, type ShapefileRow } from '../../scripts/shapefile';
import {
  chooseFile,
  chooseRoIdentifier,
  chosenCode,
  clientField,
  preview,
  previewRows,
  previewTable,
  samplePath,
  warnings,
} from './support/import';
import { stubTiles } from './support/map';

const BRAILA = 'demo-braila-apia.zip';
/** The middle of the block IL-0004, in Căzănești, Ialomița. */
const IN_BLOCK = wgs84ToStereo70([27.03, 44.65]);
const OUTSIDE = [600_000, 340_000];
const PARCEL_SIZE_M = 100;
/** The files of `openFile` have no `.prj`. */
const ASSUMED = /S-a presupus sistemul Stereo 70/;

type Attributes = ShapefileRow['attributes'];

/** A square parcel. Parcels with another `index` lie beside it. */
function parcelAt([x = 0, y = 0]: number[], index: number, attributes: Attributes): ShapefileRow {
  const west = x + index * 2 * PARCEL_SIZE_M;
  const [east, north] = [west + PARCEL_SIZE_M, y + PARCEL_SIZE_M];
  const ring: [number, number][] = [
    [west, y],
    [west, north],
    [east, north],
    [east, y],
    [west, y],
  ];
  return { ring, attributes };
}

/** The two parcels without any location, with the numbers 11 and 12. */
const WITHOUT_LOCATION = [11, 12].map((parcel_nr, index) =>
  parcelAt(OUTSIDE, index, { parcel_nr }),
);

/** 21 has its location in the file, 22 lies in a block, 23 and 24 miss it. */
const MIXED = [
  parcelAt(OUTSIDE, 0, { parcel_nr: 21, judet: 'BR', commune: 'Însurăței' }),
  parcelAt(IN_BLOCK, 0, { parcel_nr: 22, judet: '', commune: '' }),
  parcelAt(OUTSIDE, 1, { parcel_nr: 23, judet: '', commune: '' }),
  parcelAt(OUTSIDE, 2, { parcel_nr: 24, judet: '', commune: '' }),
];

async function openFile(page: Page, rows: ShapefileRow[], roCode = 'RO900000001') {
  await page.goto('/import');
  await chooseRoIdentifier(page, roCode);
  await chooseRows(page, rows);
}

async function chooseRows(page: Page, rows: ShapefileRow[]) {
  await chooseFile(page, {
    name: 'test.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(buildShapefileZip('strat', rows)),
  });
  await expect(previewRows(page)).toHaveCount(rows.length);
}

const question = (page: Page) =>
  preview(page).getByRole('group', { name: 'Completează localizarea' });
const commonCounty = (page: Page) =>
  question(page).getByRole('combobox', { name: 'Județ', exact: true });
const commonLocality = (page: Page) =>
  question(page).getByRole('textbox', { name: 'Localitate', exact: true });
const countyOf = (page: Page, number: number) =>
  previewTable(page).getByRole('combobox', { name: `Județ, parcela ${String(number)}` });
const localityOf = (page: Page, number: number) =>
  previewTable(page).getByRole('textbox', { name: `Localitate, parcela ${String(number)}` });

/** The county, the locality and the crop of a row. */
const resolvedCells = async (page: Page, row: number) =>
  (await previewRows(page).nth(row).getByRole('cell').allTextContents()).slice(1, 4);

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
});

test('a file with the official columns shows county, locality and crop without a question', async ({
  page,
}) => {
  await page.goto('/import');
  await chooseRoIdentifier(page, 'RO900000001');
  await chooseFile(page, samplePath(BRAILA));
  await expect(previewRows(page)).toHaveCount(5);

  const crops = ['Grâu', 'Orzoaică', 'Porumb', 'Plante de nutreț', 'Teren necultivat'];
  for (const [row, crop] of crops.entries()) {
    expect(await resolvedCells(page, row)).toEqual([
      'Brăila',
      'Însurăței',
      expect.stringMatching(new RegExp(`^${crop}, 2026, \\d+,\\d{2} ha$`)),
    ]);
  }
  await expect(question(page)).toHaveCount(0);
  await expect(previewTable(page).getByRole('combobox')).toHaveCount(0);
  await expect(previewTable(page).getByRole('textbox')).toHaveCount(0);
});

test('a known crop code shows its name, season and declared area', async ({ page }) => {
  await openFile(page, [
    parcelAt(OUTSIDE, 0, { parcel_nr: 1, crop_code: 106, year: 2026, area_dec: 12.34 }),
  ]);
  expect((await resolvedCells(page, 0))[2]).toBe('Orzoaică, 2026, 12,34 ha');
  await expect(warnings(page)).toHaveText([ASSUMED, /^1 parcelă are o suprafață cultivată/]);
});

test('another RO code in the file gives a warning until that RO identifier is chosen', async ({
  page,
}) => {
  await page.goto('/import');
  await chooseRoIdentifier(page, 'RO900000001');
  await chooseFile(page, samplePath(BRAILA));
  await expect(warnings(page)).toHaveText([
    'Codul APIA (RO) din fișier (RO900000005) diferă de cel ales (RO900000001).',
  ]);

  await chooseRoIdentifier(page, 'RO900000005');
  await expect(warnings(page)).toHaveCount(0);
  await expect(previewRows(page)).toHaveCount(5);
});

test('one answer fills every parcel without a location, and the question stays open', async ({
  page,
}) => {
  await openFile(page, WITHOUT_LOCATION);
  await expect(commonCounty(page)).toHaveValue('');
  await expect(commonLocality(page)).toHaveValue('');

  await commonCounty(page).selectOption('Galați');
  await commonLocality(page).fill('Tecuci');
  for (const number of [11, 12]) {
    await expect(countyOf(page, number)).toHaveValue('Galați');
    await expect(localityOf(page, number)).toHaveValue('Tecuci');
  }

  // Nothing is missing now, but the answer can still be corrected.
  await commonLocality(page).fill('Liești');
  await expect(localityOf(page, 11)).toHaveValue('Liești');
  await expect(localityOf(page, 12)).toHaveValue('Liești');
});

test('only the missing value is asked for', async ({ page }) => {
  await openFile(page, [parcelAt(OUTSIDE, 0, { parcel_nr: 1, judet: 'BR', commune: '' })]);
  await expect(commonLocality(page)).toBeVisible();
  await expect(commonCounty(page)).toHaveCount(0);
  await expect(countyOf(page, 1)).toHaveCount(0);
  expect((await resolvedCells(page, 0))[0]).toBe('Brăila');
});

test('values from the file or a block are kept and cannot be changed', async ({ page }) => {
  await openFile(page, MIXED);
  await commonCounty(page).selectOption('Galați');
  await commonLocality(page).fill('Tecuci');

  expect((await resolvedCells(page, 0)).slice(0, 2)).toEqual(['Brăila', 'Însurăței']);
  expect((await resolvedCells(page, 1)).slice(0, 2)).toEqual(['Ialomița', 'Căzănești']);
  for (const number of [21, 22]) {
    await expect(countyOf(page, number)).toHaveCount(0);
    await expect(localityOf(page, number)).toHaveCount(0);
  }
  for (const number of [23, 24]) {
    await expect(countyOf(page, number)).toHaveValue('Galați');
    await expect(localityOf(page, number)).toHaveValue('Tecuci');
  }
});

test('the location of one parcel can be changed, and a new common answer keeps it', async ({
  page,
}) => {
  await openFile(page, WITHOUT_LOCATION);
  await commonCounty(page).selectOption('Galați');
  await commonLocality(page).fill('Tecuci');

  await countyOf(page, 12).selectOption('Vrancea');
  // Typed letter by letter: the field keeps the focus and the space between two words.
  await localityOf(page, 12).fill('');
  await localityOf(page, 12).pressSequentially('Vadu Roșca');
  await expect(localityOf(page, 12)).toHaveValue('Vadu Roșca');
  await expect(countyOf(page, 11)).toHaveValue('Galați');
  await expect(localityOf(page, 11)).toHaveValue('Tecuci');
  await expect(commonLocality(page)).toHaveValue('Tecuci');

  await commonCounty(page).selectOption('Brăila');
  await commonLocality(page).fill('Ianca');
  await expect(countyOf(page, 11)).toHaveValue('Brăila');
  await expect(localityOf(page, 11)).toHaveValue('Ianca');
  await expect(countyOf(page, 12)).toHaveValue('Vrancea');
  await expect(localityOf(page, 12)).toHaveValue('Vadu Roșca');
});

test('a cleared location of one parcel takes the next common answer', async ({ page }) => {
  await openFile(page, WITHOUT_LOCATION);
  await commonLocality(page).fill('Tecuci');
  await localityOf(page, 12).fill('');
  await expect(localityOf(page, 12)).toHaveValue('');
  await expect(localityOf(page, 11)).toHaveValue('Tecuci');

  await commonLocality(page).fill('Ianca');
  await expect(localityOf(page, 12)).toHaveValue('Ianca');
});

test('another file does not keep the answers', async ({ page }) => {
  await openFile(page, WITHOUT_LOCATION);
  await commonCounty(page).selectOption('Galați');
  await commonLocality(page).fill('Tecuci');
  await localityOf(page, 12).fill('Ianca');

  await chooseRows(page, WITHOUT_LOCATION);
  await expect(commonCounty(page)).toHaveValue('');
  await expect(commonLocality(page)).toHaveValue('');
  for (const number of [11, 12]) {
    await expect(countyOf(page, number)).toHaveValue('');
    await expect(localityOf(page, number)).toHaveValue('');
  }
});

test('another client keeps the preview and the answers, without the warning about known numbers', async ({
  page,
}) => {
  // RO900000001 has the parcel 016 in the demo data.
  const rows = [parcelAt(OUTSIDE, 0, { parcel_nr: '016', farm_id: 'RO900000005' })];
  await openFile(page, rows);
  await expect(warnings(page)).toHaveText([
    ASSUMED,
    /^Codul APIA \(RO\) din fișier/,
    '1 parcelă din fișier are un număr care există deja la acest cod APIA (RO).',
  ]);
  await commonLocality(page).fill('Tecuci');

  await clientField(page).selectOption('farmer-01');
  await expect(chosenCode(page)).toHaveText('RO900000006');
  await expect(warnings(page)).toHaveText([
    ASSUMED,
    'Codul APIA (RO) din fișier (RO900000005) diferă de cel ales (RO900000006).',
  ]);
  await expect(previewRows(page)).toHaveCount(1);
  await expect(commonLocality(page)).toHaveValue('Tecuci');
  await expect(previewTable(page).getByRole('textbox')).toHaveValue('Tecuci');
});
