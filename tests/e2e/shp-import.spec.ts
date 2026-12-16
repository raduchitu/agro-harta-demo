import { writeFile } from 'node:fs/promises';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { strToU8, unzipSync, zipSync } from 'fflate';
import { buildShapefileZip, type ShapefileRow } from '../../scripts/shapefile';
import {
  chooseFile,
  chooseRoIdentifier,
  clientField,
  dropFiles,
  dropZone,
  expectPreview,
  fileButton,
  optionsOf,
  preview,
  previewMap,
  previewRows,
  previewTable,
  roField,
  samplePath,
  warnings,
} from './support/import';
import { stubTiles, switchAccount, TILES } from './support/map';

const STORAGE_KEY = 'agro-harta-demo';
const IALOMITA = 'demo-ialomita-stereo70.zip';
const TELEORMAN = 'demo-teleorman-fara-prj.zip';
const BRAILA = 'demo-braila-apia.zip';
/** The padding of `fitBounds` in the fallback adapter. */
const FIT_PADDING_PX = 48;
/** The width of an outline, and the blending at its edge. */
const OUTLINE_TOLERANCE_PX = 5;

const problem = (page: Page) => page.getByRole('alert');
const progress = (page: Page) => page.getByRole('progressbar');

type Files = Record<string, Uint8Array>;

/** A clockwise square of 100 m or 0.001 degrees. */
function parcelAt(x: number, y: number, attributes: ShapefileRow['attributes']): ShapefileRow {
  const size = x > 180 ? 100 : 0.001;
  const ring: [number, number][] = [
    [x, y],
    [x, y + size],
    [x + size, y + size],
    [x + size, y],
    [x, y],
  ];
  return { ring, attributes };
}

/** The files of a layer named `strat`, with two parcels in Stereo 70. */
function layerFiles(prj?: string): Files {
  const rows = ['A', 'B'].map((nume, index) => parcelAt(600_000 + index * 200, 340_000, { nume }));
  return unzipSync(buildShapefileZip('strat', rows, { prj }));
}

function fileOf(files: Files, name: string): Uint8Array {
  const bytes = files[name];
  if (!bytes) throw new Error(`No file ${name}`);
  return bytes;
}

function without(files: Files, name: string): Files {
  return Object.fromEntries(Object.entries(files).filter(([other]) => other !== name));
}

function withShapeType(type: number): Files {
  const files = layerFiles();
  const shp = fileOf(files, 'strat.shp');
  new DataView(shp.buffer, shp.byteOffset).setInt32(32, type, true);
  return files;
}

function withEmptyShapes(): Files {
  const files = layerFiles();
  const shp = fileOf(files, 'strat.shp');
  // Each record has one ring of five points.
  for (const row of [0, 1]) new DataView(shp.buffer, shp.byteOffset).setInt32(108 + row * 136, 0);
  return files;
}

function cutOff(name: string): Files {
  const files = layerFiles();
  return { ...files, [name]: fileOf(files, name).slice(0, -40) };
}

const upload = (bytes: Uint8Array, name = 'test.zip') => ({
  name,
  mimeType: 'application/zip',
  buffer: Buffer.from(bytes),
});

async function openImport(page: Page, roCode?: string) {
  await page.goto('/import');
  if (roCode) await chooseRoIdentifier(page, roCode);
}

/** Nothing is chosen, and nothing of a file is shown. */
async function expectEmptyScreen(page: Page) {
  await expect(page).toHaveURL('/import');
  await expect(clientField(page)).toHaveValue('');
  await expect(roField(page)).toHaveValue('');
  await expect(fileButton(page)).toBeDisabled();
  await expect(preview(page)).toHaveCount(0);
  await expect(progress(page)).toHaveCount(0);
  await expect(problem(page)).toHaveCount(0);
}

async function resetDemoData(page: Page) {
  await page.getByRole('button', { name: /^Cont:/ }).click();
  await page.getByRole('button', { name: 'Resetează datele demo' }).click();
  const dialog = page.getByRole('dialog', { name: 'Resetezi datele demo?' });
  await dialog.getByRole('button', { name: 'Resetează' }).click();
  await expect(dialog).toBeHidden();
}

/** Each chosen file is read only after `releaseFiles`. */
async function holdFiles(page: Page) {
  await page.evaluate(() => {
    const read = Blob.prototype.arrayBuffer;
    const held: (() => void)[] = [];
    Blob.prototype.arrayBuffer = async function () {
      // The map reads blobs too.
      if (this instanceof File) await new Promise<void>((resolve) => held.push(resolve));
      return read.call(this);
    };
    Object.assign(window, { heldFiles: held });
  });
}

const heldFileCount = (page: Page) =>
  page.evaluate(() => (window as unknown as { heldFiles: unknown[] }).heldFiles.length);

async function releaseFiles(page: Page) {
  await page.evaluate(() => {
    (window as unknown as { heldFiles: (() => void)[] }).heldFiles.forEach((release) => release());
  });
}

/** The most common colour of the preview map, and where the outlines are, in its pixels. */
async function drawnOnPreview(page: Page) {
  const png = (await previewMap(page).screenshot()).toString('base64');
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const { width, height } = image;
    const context = new OffscreenCanvas(width, height).getContext('2d');
    if (!context) throw new Error('No canvas');
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, width, height).data;
    const colours = new Map<string, number>();
    const edges = { left: width, top: height, right: 0, bottom: 0 };
    for (let offset = 0; offset < pixels.length; offset += 4) {
      const [red = 0, green = 0, blue = 0] = pixels.subarray(offset, offset + 3);
      const colour = [red, green, blue].join();
      colours.set(colour, (colours.get(colour) ?? 0) + 1);
      // Loose limits, because the outlines are blended with what is under them.
      if (red > 170 && green < 110 && blue > 140) {
        const x = (offset / 4) % width;
        const y = Math.floor(offset / 4 / width);
        edges.left = Math.min(edges.left, x);
        edges.right = Math.max(edges.right, x);
        edges.top = Math.min(edges.top, y);
        edges.bottom = Math.max(edges.bottom, y);
      }
    }
    const background = [...colours].sort(([, a], [, b]) => b - a)[0]?.[0];
    return { width, height, background, ...edges };
  }, png);
}

/** The outlines are in the middle of the map and fill it up to the padding. */
async function expectFittedParcels(page: Page) {
  await expect(async () => {
    const { width, height, left, top, right, bottom } = await drawnOnPreview(page);
    const free = { left, right: width - right, top, bottom: height - bottom };
    expect(Math.abs(free.left - free.right)).toBeLessThanOrEqual(OUTLINE_TOLERANCE_PX);
    expect(Math.abs(free.top - free.bottom)).toBeLessThanOrEqual(OUTLINE_TOLERANCE_PX);
    const smallest = Math.min(free.left, free.top);
    expect(Math.abs(smallest - FIT_PADDING_PX)).toBeLessThanOrEqual(OUTLINE_TOLERANCE_PX);
  }).toPass();
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
});

const WAYS = {
  'a drop': (page: Page, path: string) => dropFiles(page, dropZone(page), [path]),
  'the file button': (page: Page, path: string) => chooseFile(page, path),
};

for (const [way, give] of Object.entries(WAYS)) {
  test(`${way} shows the parcels of a file on the map and in the table`, async ({ page }) => {
    await openImport(page, 'RO900000001');
    await give(page, samplePath(IALOMITA));

    await expectPreview(page, IALOMITA, 4);
    await expect(warnings(page)).toHaveCount(0);
    await expect(previewTable(page).getByRole('columnheader')).toHaveText([
      'Număr',
      'Județ',
      'Localitate',
      'Cultură',
      'NR_PARC',
      'BLOC_FIZ',
      'JUDET',
      'LOCALIT',
      'SUPRAF_HA',
      'OBS',
    ]);
    await expect(previewRows(page).first().getByRole('cell')).toHaveText([
      '1',
      'Ialomița',
      'Căzănești',
      '–',
      'D1',
      'IL-0004',
      'Ialomița',
      'Căzănești',
      /^\d+,\d{1,2}$/,
      'DATE DEMONSTRATIVE',
    ]);
    await expect(preview(page).getByText('Hartă demo', { exact: true })).toBeVisible();
    await expectFittedParcels(page);
    await expect
      .poll(async () => (await drawnOnPreview(page)).background)
      .toBe(TILES.satellite.colour);
  });
}

test('a file with the official columns shows its numbers, dates and missing values', async ({
  page,
}) => {
  await openImport(page, 'RO900000005');
  await chooseFile(page, samplePath(BRAILA));
  await expectPreview(page, BRAILA, 5);
  await expect(warnings(page)).toHaveCount(0);
  const cell = (row: number, text: string) =>
    previewRows(page).nth(row).getByRole('cell', { name: text, exact: true });
  await expect(previewRows(page).getByRole('cell').first()).toHaveText('101');
  await expect(cell(3, '15.03.2026')).toBeVisible();
  // In the column of the file, and as the locality of the parcel.
  await expect(cell(3, 'Însurăței')).toHaveCount(2);
  await expect(cell(3, '2026')).toBeVisible();
  await expect(cell(4, '–')).toHaveCount(1);
});

test('no file can be chosen or dropped before the RO identifier is chosen', async ({ page }) => {
  await openImport(page);
  const dropEverywhere = async () => {
    await expect(fileButton(page)).toBeDisabled();
    for (const target of [dropZone(page), page.getByRole('heading', { name: 'Import SHP' })]) {
      await dropFiles(page, target, [samplePath(IALOMITA)]);
    }
    // The browser did not open the file, in this tab or in a new one.
    await expect(page.getByRole('heading', { name: 'Import SHP' })).toBeVisible();
    expect(page.context().pages()).toHaveLength(1);
    await expect(page).toHaveURL('/import');
    await expect(preview(page)).toHaveCount(0);
    await expect(progress(page)).toHaveCount(0);
  };
  await holdFiles(page);
  await dropEverywhere();
  await clientField(page).selectOption('company-01');
  await dropEverywhere();
  expect(await heldFileCount(page)).toBe(0);

  await roField(page).selectOption({ label: 'RO900000002' });
  await expect(fileButton(page)).toBeEnabled();
  // Another client takes the RO identifier back.
  await clientField(page).selectOption('farmer-01');
  await dropEverywhere();
});

test('a file dropped beside the drop zone is not opened', async ({ page }) => {
  await openImport(page, 'RO900000001');
  await dropFiles(page, page.getByRole('heading', { name: 'Import SHP' }), [samplePath(IALOMITA)]);
  await expect(fileButton(page)).toBeEnabled();
  expect(page.context().pages()).toHaveLength(1);
  await expect(page).toHaveURL('/import');
  await expect(preview(page)).toHaveCount(0);
});

test('a file without a projection is shown with a warning', async ({ page }) => {
  await openImport(page, 'RO900000005');
  await chooseFile(page, samplePath(TELEORMAN));
  await expectPreview(page, TELEORMAN, 3);
  await expect(warnings(page)).toHaveText([/S-a presupus sistemul Stereo 70/]);
  await expectFittedParcels(page);
});

const layer = layerFiles();
const REFUSED: [string, Uint8Array, string][] = [
  ['without .shp', zipSync(without(layer, 'strat.shp')), 'Arhiva nu conține un fișier .shp.'],
  [
    'without .dbf',
    zipSync(without(layer, 'strat.dbf')),
    'Arhiva nu conține fișierul .dbf al stratului.',
  ],
  ['with points', zipSync(withShapeType(1)), 'Fișierul .shp nu conține poligoane.'],
  ['with only empty shapes', zipSync(withEmptyShapes()), 'Fișierul .shp nu conține poligoane.'],
  [
    'with two layers',
    zipSync({ ...layer, 'alt.shp': fileOf(layer, 'strat.shp') }),
    'Arhiva conține mai multe straturi SHP. Păstrează unul singur.',
  ],
  ['that is a text file', strToU8('doar text'), 'Fișierul nu poate fi citit ca arhivă ZIP.'],
  [
    'with a cut-off .shp',
    zipSync(cutOff('strat.shp')),
    'Fișierele .shp și .dbf nu au același număr de rânduri. Unul dintre ele este incomplet.',
  ],
  ['with a cut-off .dbf', zipSync(cutOff('strat.dbf')), 'Fișierul .dbf nu poate fi citit.'],
  ['with other text as .prj', zipSync(layerFiles('alt text')), 'Fișierul .prj nu poate fi citit.'],
  [
    'in degrees without .prj',
    buildShapefileZip('strat', [parcelAt(27, 44.6, { nume: 'A' })]),
    'Fișierul are parcele în afara României. Verifică sistemul de coordonate al fișierului.',
  ],
];

for (const [name, bytes, text] of REFUSED) {
  test(`a file ${name} gives a message and no preview`, async ({ page }) => {
    await openImport(page, 'RO900000001');
    await chooseFile(page, upload(bytes));
    await expect(problem(page)).toHaveText(text);
    await expect(preview(page)).toHaveCount(0);
  });
}

test('two files at once give a message and no preview', async ({ page }) => {
  await openImport(page, 'RO900000001');
  await dropFiles(page, dropZone(page), [samplePath(IALOMITA), samplePath(TELEORMAN)]);
  await expect(problem(page)).toHaveText('Alege un singur fișier ZIP.');
  await expect(preview(page)).toHaveCount(0);
});

test('a second file that fails replaces the preview, and another one can be chosen', async ({
  page,
}) => {
  await openImport(page, 'RO900000001');
  await chooseFile(page, samplePath(IALOMITA));
  await expectPreview(page, IALOMITA, 4);

  await chooseFile(page, upload(strToU8('doar text')));
  await expect(problem(page)).toHaveText('Fișierul nu poate fi citit ca arhivă ZIP.');
  await expect(preview(page)).toHaveCount(0);

  await chooseFile(page, samplePath(IALOMITA));
  await expectPreview(page, IALOMITA, 4);
  await expect(problem(page)).toHaveCount(0);
  // Empty again, so that the browser also reports the same file when it is chosen once more.
  await expect(page.locator('input[type=file]')).toHaveValue('');
});

test('a company user sees only the own company and its RO identifiers', async ({ page }) => {
  await openImport(page);
  await expect(optionsOf(clientField(page))).toHaveCount(7);
  await switchAccount(page, 'user-company');
  await expect(optionsOf(clientField(page))).toHaveText(['Agro Farm SRL (demo)']);
  await clientField(page).selectOption('company-01');
  await expect(optionsOf(roField(page))).toHaveText(['RO900000001', 'RO900000002']);
});

test('a client without an RO identifier gets a message', async ({ page }) => {
  await openImport(page);
  // The state is stored on the first change.
  await switchAccount(page, 'user-company');
  await switchAccount(page, 'user-admin');
  await page.evaluate((key) => {
    const stored = JSON.parse(localStorage.getItem(key) ?? '');
    const { companies } = stored.state.data;
    companies.push({ ...companies[0], id: 'company-99', name: 'Firmă fără cod (demo)' });
    localStorage.setItem(key, JSON.stringify(stored));
  }, STORAGE_KEY);
  await page.reload();

  const message = page.getByText('Clientul ales nu are niciun identificator RO');
  await expect(message).toHaveCount(0);
  await clientField(page).selectOption('company-99');
  await expect(message).toBeVisible();
  await expect(roField(page)).toBeDisabled();
  await expect(fileButton(page)).toBeDisabled();

  await clientField(page).selectOption('company-01');
  await expect(message).toHaveCount(0);
});

test('a second file is not taken while the first one is read', async ({ page }) => {
  await openImport(page, 'RO900000001');
  await holdFiles(page);
  await chooseFile(page, samplePath(IALOMITA));
  await expect(progress(page)).toBeVisible();
  await expect(page.getByRole('status')).toHaveText(`Se citește fișierul ${IALOMITA}…`);
  await expect(fileButton(page)).toBeDisabled();
  await dropFiles(page, dropZone(page), [samplePath(TELEORMAN)]);
  expect(await heldFileCount(page)).toBe(1);

  await releaseFiles(page);
  await expectPreview(page, IALOMITA, 4);
  await expect(progress(page)).toHaveCount(0);
  await expect(fileButton(page)).toBeEnabled();
});

test('the preview stays when another client is chosen', async ({ page }) => {
  await openImport(page, 'RO900000001');
  await chooseFile(page, samplePath(IALOMITA));
  await expectPreview(page, IALOMITA, 4);
  await chooseRoIdentifier(page, 'RO900000006');
  await expectPreview(page, IALOMITA, 4);
});

const CHANGES = {
  'an account switch': (page: Page) => switchAccount(page, 'user-company'),
  'a data reset': resetDemoData,
};

for (const [name, change] of Object.entries(CHANGES)) {
  test(`${name} discards the open preview`, async ({ page }) => {
    await openImport(page, 'RO900000005');
    await chooseFile(page, samplePath(TELEORMAN));
    await expectPreview(page, TELEORMAN, 3);
    await change(page);
    await expectEmptyScreen(page);
    await expect(page.getByText('Teleorman Cereale SRL (demo)')).toHaveCount(
      name === 'a data reset' ? 1 : 0,
    );
  });

  test(`${name} discards a file that is still being read`, async ({ page }) => {
    await openImport(page, 'RO900000005');
    await holdFiles(page);
    await chooseFile(page, samplePath(TELEORMAN));
    await expect(progress(page)).toBeVisible();
    await change(page);
    await expectEmptyScreen(page);

    await releaseFiles(page);
    // Long enough to read the file: nothing on the screen tells that it is done.
    await page.waitForTimeout(500);
    await expectEmptyScreen(page);
  });
}

/** As many columns and rows as a real file. */
async function writeWideFile(testInfo: TestInfo): Promise<string> {
  const COLUMNS = 18;
  const ROWS = 69;
  const rows = Array.from({ length: ROWS }, (_row, row) =>
    parcelAt(
      600_000 + row * 200,
      340_000,
      Object.fromEntries(
        Array.from({ length: COLUMNS }, (_column, column) => [
          `col_${String(column + 1)}`,
          `Valoarea ${String(column + 1)} din rândul ${String(row + 1)}`,
        ]),
      ),
    ),
  );
  const file = testInfo.outputPath('lat.zip');
  await writeFile(file, buildShapefileZip('strat', rows));
  return file;
}

test('a file with many columns and rows scrolls inside the table', async ({ page }, testInfo) => {
  await openImport(page, 'RO900000001');
  await dropFiles(page, dropZone(page), [await writeWideFile(testInfo)]);
  await expect(previewRows(page)).toHaveCount(69);
  await expect(preview(page).getByRole('heading')).toHaveText('lat.zip: 69 de parcele');

  const table = await previewTable(page).evaluate((element) => ({
    wide: element.scrollWidth > element.clientWidth,
    high: element.scrollHeight > element.clientHeight,
  }));
  expect(table).toEqual({ wide: true, high: true });
  // No element around the table is wider than its frame.
  const widened = await previewTable(page).evaluate((element) => {
    const found: string[] = [];
    for (let outer = element.parentElement; outer; outer = outer.parentElement) {
      if (outer.scrollWidth > outer.clientWidth) found.push(outer.className || outer.tagName);
    }
    return found;
  });
  expect(widened).toEqual([]);

  const last = previewRows(page).last().getByRole('cell').last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
});
