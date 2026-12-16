/** Helpers for the boundary editor, shared by the browser tests and the scenario steps. */
import { expect, type Page } from '@playwright/test';
import type { Polygon, Position } from 'geojson';
import type { DemoData, Parcel } from '@/domain/types';
import { STORAGE_KEY } from '@/store/createAppStore';
import { box, map, parcelGeometry, rowView, settledMapImage, tableRow, type Area } from './map';

/** The draft colour in `src/map/fallback/editSession.ts`. */
const DRAFT_COLOUR = [255, 51, 0];
const COLOUR_TOLERANCE = 12;

export interface Point {
  x: number;
  y: number;
}

export const startButton = (page: Page) =>
  page.getByRole('button', { name: 'Modifică conturul', exact: true });
export const editor = (page: Page) => page.getByRole('region', { name: 'Editor contur' });
export const saveButton = (page: Page) =>
  editor(page).getByRole('button', { name: 'Salvează', exact: true });
export const cancelButton = (page: Page) =>
  editor(page).getByRole('button', { name: 'Renunță', exact: true });
/** Below the start button, or in the open editor. */
export const resetButton = (page: Page) =>
  page.getByRole('button', { name: 'Resetează conturul', exact: true });

/** Selects the parcel in the table, which also moves the map to it, and opens the editor. */
export async function startEdit(page: Page, number: string) {
  await tableRow(page, number).getByRole('button').click();
  await startButton(page).click();
  await expect(editor(page)).toBeVisible();
  await settledMapImage(page);
}

/** Saves the draft. A saved edit closes the editor. */
export async function saveEdit(page: Page) {
  await saveButton(page).click();
  await expect(editor(page)).toHaveCount(0);
}

/** Where the map shows a position, after it moved to this parcel with its imported boundary. */
export async function pointOnMap(page: Page, number: string, position: Position): Promise<Point> {
  const { left, top } = await rowView(page, number)({ type: 'Polygon', coordinates: [[position]] });
  return { x: left, y: top };
}

/** The corners of the imported boundary: south-west, south-east, north-east and north-west. */
export async function cornersOnMap(page: Page, number: string) {
  const [sw, se, ne, nw] = await Promise.all(
    (parcelGeometry(number) as Polygon).coordinates[0]?.map((position) =>
      pointOnMap(page, number, position),
    ) ?? [],
  );
  if (!sw || !se || !ne || !nw) throw new Error(`Parcel ${number} does not have four corners`);
  return { sw, se, ne, nw };
}

export const moved = ({ x, y }: Point, right: number, down: number): Point => ({
  x: x + right,
  y: y + down,
});
export const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export async function drag(page: Page, from: Point, to: Point) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
}

/** The parcel in the browser's storage. */
export async function storedParcel(page: Page, number: string): Promise<Parcel> {
  const text = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
  const { state } = JSON.parse(text ?? '') as { state: { data: DemoData } };
  const parcel = state.data.parcels.find((candidate) => candidate.number === number);
  if (!parcel) throw new Error(`No stored parcel ${number}`);
  return parcel;
}

/** The points of the saved boundary on the map, without the closing one. */
export async function savedPointsOnMap(page: Page, number: string): Promise<Point[]> {
  const { geometryModified } = await storedParcel(page, number);
  if (geometryModified?.type !== 'Polygon') throw new Error(`No edited boundary of ${number}`);
  const ring = geometryModified.coordinates[0] ?? [];
  return Promise.all(ring.slice(0, -1).map((position) => pointOnMap(page, number, position)));
}

/** Where the map shows pixels of this colour in an area, or `null` without any. */
export async function colourOnMap(
  page: Page,
  colour: number[],
  { left, top, right, bottom }: Area,
): Promise<Area | null> {
  await settledMapImage(page);
  const clip = { x: left, y: top, width: right - left, height: bottom - top };
  const png = (await page.screenshot({ clip })).toString('base64');
  return page.evaluate(
    async ({ png, colour, tolerance, clip }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
      if (!context) throw new Error('No canvas');
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, image.width, image.height);
      const found = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
      for (let offset = 0; offset < data.length; offset += 4) {
        const matches = colour.every(
          (value, channel) => Math.abs((data[offset + channel] ?? 0) - value) <= tolerance,
        );
        if (!matches) continue;
        const x = clip.x + ((offset / 4) % image.width);
        const y = clip.y + Math.floor(offset / 4 / image.width);
        found.left = Math.min(found.left, x);
        found.top = Math.min(found.top, y);
        found.right = Math.max(found.right, x);
        found.bottom = Math.max(found.bottom, y);
      }
      return found.right < 0 ? null : found;
    },
    { png, colour, tolerance: COLOUR_TOLERANCE, clip },
  );
}

/** Where the map, or this area of it, shows the draft with its points, or `null` without it. */
export async function draftOnMap(page: Page, area?: Area) {
  const { x, y, width, height } = await box(map(page));
  const whole = { left: x, top: y, right: x + width, bottom: y + height };
  return colourOnMap(page, DRAFT_COLOUR, area ?? whole);
}
