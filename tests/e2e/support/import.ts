/** Helpers for the import screen, shared by the browser tests and the scenario steps. */
import path from 'node:path';
import { expect, type Locator, type Page } from '@playwright/test';
import { SEED } from './map';

const SAMPLES_DIR = path.resolve(import.meta.dirname, '../../../public/samples');
export const samplePath = (fileName: string) => path.join(SAMPLES_DIR, fileName);

export const clientField = (page: Page) => page.getByRole('combobox', { name: 'Client' });
export const roField = (page: Page) => page.getByRole('combobox', { name: 'Identificator RO' });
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

/** Chooses the client of this RO identifier, then the RO identifier. */
export async function chooseRoIdentifier(page: Page, roCode: string) {
  const ro = SEED.roIdentifiers.find(({ code }) => code === roCode);
  if (!ro) throw new Error(`No RO identifier ${roCode}`);
  await clientField(page).selectOption(ro.owner.id);
  await roField(page).selectOption({ label: roCode });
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
