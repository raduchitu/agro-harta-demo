/** Helpers for the import screen, shared by the browser tests and the scenario steps. */
import path from 'node:path';
import { expect, type Locator, type Page } from '@playwright/test';
import type { AreaGeometry, DemoData } from '@/domain/types';
import { STORAGE_KEY } from '@/store/createAppStore';
import { drawnOnMap, fittedView, map, SEED, settledMapImage, zoomOut } from './map';

const SAMPLES_DIR = path.resolve(import.meta.dirname, '../../../public/samples');
export const samplePath = (fileName: string) => path.join(SAMPLES_DIR, fileName);

export const clientField = (page: Page) => page.getByRole('combobox', { name: 'Client' });
/** The list of codes, only for a client with several from earlier data. */
export const roField = (page: Page) => page.getByRole('combobox', { name: 'Cod APIA (RO)' });
/** The only code of the client, as text. The preview repeats it, so that one does not count. */
export const chosenCode = (page: Page) =>
  page.getByRole('main').locator('dd:not([aria-label="Previzualizare"] dd)');
export const fileButton = (page: Page) => page.getByRole('button', { name: 'Alege fișierul' });
export const dropZone = (page: Page) => page.getByRole('group', { name: 'Zona pentru fișier' });

export const preview = (page: Page) => page.getByRole('region', { name: 'Previzualizare' });
export const previewMap = (page: Page) =>
  page.getByRole('region', { name: 'Harta parcelelor din fișier' });
export const previewTable = (page: Page) =>
  page.getByRole('region', { name: 'Parcelele din fișier' });
/** The rows of parcels, without the column names. */
export const previewRows = (page: Page) => previewTable(page).locator('tbody').getByRole('row');
export const warnings = (page: Page) => preview(page).getByRole('status');

/** The options of a field, without "Alege". */
export const optionsOf = (field: Locator) => field.locator('option:not([value=""])');

export const newCodeField = (page: Page) => page.getByRole('textbox', { name: 'Cod APIA (RO)' });
export const addCodeButton = (page: Page) =>
  page.getByRole('button', { name: 'Adaugă cod APIA (RO)' });
export const confirmButton = (page: Page) =>
  preview(page).getByRole('button', { name: 'Importă parcelele' });
export const mapLink = (page: Page) => page.getByRole('link', { name: 'Arată parcelele pe hartă' });
/** What the screen says after an import. */
export const importResult = (page: Page) =>
  page
    .getByRole('status')
    .filter({ has: mapLink(page) })
    .getByRole('paragraph');

/** The tables in the browser. It stores them at the first change; until then, the demo data. */
export async function storedTables(page: Page): Promise<DemoData> {
  const stored = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
  return stored === null ? SEED : (JSON.parse(stored) as { state: { data: DemoData } }).state.data;
}

/** Chooses the client of this RO identifier, then the code if the client has several. */
export async function chooseRoIdentifier(page: Page, roCode: string) {
  const { roIdentifiers } = await storedTables(page);
  const ro = roIdentifiers.find(({ code }) => code === roCode);
  if (!ro) throw new Error(`No RO identifier ${roCode}`);
  await clientField(page).selectOption(ro.owner.id);
  if (roIdentifiers.filter(({ owner }) => owner.id === ro.owner.id).length > 1) {
    await roField(page).selectOption({ label: roCode });
  } else {
    await expect(chosenCode(page)).toHaveText(roCode);
  }
}

/** Each chosen file is read only after `releaseFiles`. */
export async function holdFiles(page: Page) {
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

export const heldFileCount = (page: Page) =>
  page.evaluate(() => (window as unknown as { heldFiles: unknown[] }).heldFiles.length);

export async function releaseFiles(page: Page) {
  await page.evaluate(() => {
    (window as unknown as { heldFiles: (() => void)[] }).heldFiles.forEach((release) => release());
  });
}

type ChosenFile = string | { name: string; mimeType: string; buffer: Buffer };

/** Chooses a file through the file button. */
export async function chooseFile(page: Page, file: ChosenFile) {
  const chooser = page.waitForEvent('filechooser');
  await fileButton(page).click();
  await (await chooser).setFiles(file);
}

/**
 * Drags files from outside the browser to the middle of an element. The browser does what it
 * would do for a user, so it opens a file that the page does not take.
 */
export async function dropFiles(page: Page, target: Locator, files: string[]) {
  const area = await target.boundingBox();
  if (!area) throw new Error('The element is not visible');
  const browser = await page.context().newCDPSession(page);
  for (const type of ['dragEnter', 'dragOver', 'drop'] as const) {
    await browser.send('Input.dispatchDragEvent', {
      type,
      x: area.x + area.width / 2,
      y: area.y + area.height / 2,
      data: { items: [], files, dragOperationsMask: 1 },
    });
  }
  await browser.detach();
}

/** The preview has this many parcels, in its title and in its table, and its map is ready. */
export async function expectPreview(page: Page, fileName: string, count: number) {
  await expect(preview(page).getByRole('heading')).toHaveText(
    `${fileName}: ${String(count)} parcele`,
  );
  await expect(previewRows(page)).toHaveCount(count);
  await expect(previewMap(page)).toHaveAttribute('data-ready', 'true');
}

/** The width of an outline, and the blending at its edge. */
const OUTLINE_TOLERANCE_PX = 5;

/** Follows the link of the result to the map. */
export async function openImportedParcels(page: Page) {
  await mapLink(page).click();
  await expect(page).toHaveURL('/harta');
  await expect(map(page)).toHaveAttribute('data-ready', 'true');
}

/** The map screen was fitted to these parcels and draws no other ones. It is zoomed out after. */
export async function expectMapFits(page: Page, geometries: AreaGeometry[]) {
  await settledMapImage(page);
  // The labels at the edges of the fitted map would hide a part of the outlines.
  await zoomOut(page);
  const areaOf = await fittedView(page, geometries, 1);
  const areas = await Promise.all(geometries.map(areaOf));
  const { parcels: drawn } = await drawnOnMap(page);
  if (!drawn) throw new Error('No parcel is drawn');
  const distances = {
    left: drawn.left - Math.min(...areas.map(({ left }) => left)),
    top: drawn.top - Math.min(...areas.map(({ top }) => top)),
    right: drawn.right - Math.max(...areas.map(({ right }) => right)),
    bottom: drawn.bottom - Math.max(...areas.map(({ bottom }) => bottom)),
  };
  for (const [edge, distance] of Object.entries(distances)) {
    expect(Math.abs(distance), `${edge} edge`).toBeLessThanOrEqual(OUTLINE_TOLERANCE_PX);
  }
}

/** Fills the real storage of the browser, so that not one more character fits. */
export async function fillStorage(page: Page) {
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

export async function resetDemoData(page: Page) {
  await page.getByRole('button', { name: /^Cont:/ }).click();
  await page.getByRole('button', { name: 'Resetează datele demo' }).click();
  const dialog = page.getByRole('dialog', { name: 'Resetezi datele demo?' });
  await dialog.getByRole('button', { name: 'Resetează' }).click();
  await expect(dialog).toBeHidden();
}
