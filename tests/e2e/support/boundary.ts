/** Helpers for the boundary editor, shared by the browser tests and the scenario steps. */
import { expect, type Page } from '@playwright/test';
import type { Polygon, Position } from 'geojson';
import { generateSeed } from '@/data/generateSeed';
import type { DemoData, Parcel } from '@/domain/types';
import { today } from '@/lib/dates';
import type { PolygonStyle } from '@/map';
import { COMPARISON_STYLE } from '@/map/layers/comparison';
import { STORAGE_KEY, STORE_VERSION } from '@/store/createAppStore';
import {
  box,
  map,
  openMap,
  parcelGeometry,
  rowView,
  settledMapImage,
  tableRow,
  type Area,
} from './map';

/** The draft colour in `src/map/fallback/editSession.ts`. */
const DRAFT_COLOUR = [255, 51, 0];
/** The draft in the same file. Its fill lies above the comparison. */
export const DRAFT_STYLE: PolygonStyle = {
  fill: '#ff3300',
  fillOpacity: 0.15,
  stroke: '#ff3300',
  strokeWidth: 3,
};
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

export const leaveQuestion = (page: Page) =>
  page.getByRole('dialog', { name: 'Părăsești harta?', exact: true });
export const resetQuestion = (page: Page) =>
  page.getByRole('dialog', { name: 'Resetezi conturul?', exact: true });

export async function openScreen(page: Page, name: string) {
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  await nav.getByRole('link', { name, exact: true }).click();
}

/** Opens the map with changed demo data. A later reload keeps what the test saved. */
export async function openMapWith(
  page: Page,
  currentUserId: string,
  change: (data: DemoData) => Partial<DemoData>,
) {
  const seed = generateSeed({ referenceDate: today() });
  const data: DemoData = { ...seed, ...change(seed) };
  await page.addInitScript(
    ([key, value]) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    },
    [
      STORAGE_KEY,
      JSON.stringify({ state: { data, currentUserId }, version: STORE_VERSION }),
    ] as const,
  );
  await openMap(page);
}

export const withoutEditPermission = ({ users }: DemoData) =>
  users.map((user) => ({
    ...user,
    permissions: user.permissions.filter((permission) => permission !== 'parcels.editBoundary'),
  }));

export const hexColour = (hex: string) =>
  [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
export const around = ({ x, y }: Point): Area => ({
  left: Math.round(x) - 8,
  top: Math.round(y) - 8,
  right: Math.round(x) + 8,
  bottom: Math.round(y) + 8,
});

export async function confirmReset(page: Page) {
  await resetButton(page).click();
  await resetQuestion(page).getByRole('button', { name: 'Resetează', exact: true }).click();
}

export const comparisonSwitch = (page: Page) =>
  page.getByRole('checkbox', { name: 'Compară cu conturul importat', exact: true });

/** The legend entries of the comparison: none, or all three. */
export const comparisonLegend = (page: Page) =>
  page
    .getByRole('region', { name: 'Legendă' })
    .getByRole('listitem')
    .filter({ hasText: /^(Contur importat|Teren adăugat|Teren eliminat)$/ });

/** Where the map shows the imported outline in this area. The points of a draft are white too. */
export const importedOutlineOnMap = (page: Page, area: Area) =>
  colourOnMap(page, hexColour(COMPARISON_STYLE.original.stroke), area);

/** Opens the tab "Modificări contur" beside the map or on the details screen. */
export async function openGeometryTab(page: Page) {
  const main = page.getByRole('main');
  await main.getByRole('tab', { name: 'Modificări contur', exact: true }).click();
  return main.getByRole('tabpanel', { name: 'Modificări contur', exact: true });
}

/** The imported area, the edited area and the difference, in the open tab. */
export const geometryFigures = (page: Page) =>
  page
    .getByRole('main')
    .getByRole('tabpanel', { name: 'Modificări contur', exact: true })
    .getByRole('definition');
