/** Helpers for the map screen, shared by the browser tests and the scenario steps. */
import { expect, type Locator, type Page } from '@playwright/test';
import { generateSeed } from '@/data/generateSeed';
import type { AreaGeometry } from '@/domain/types';
import { boundsOf } from '@/map/bounds';

// One-colour tiles, so that a test can tell the base map from the layers.
export const TILES = {
  satellite: {
    url: 'https://server.arcgisonline.com/**',
    colour: '30,58,95',
    png: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGOQs4oHAAExALh6BwjnAAAAAElFTkSuQmCC',
  },
  street: {
    url: 'https://tile.openstreetmap.org/**',
    colour: '219,234,254',
    png: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGO4/eofAAVnAsSX3K5QAAAAAElFTkSuQmCC',
  },
};
export const PLAIN_COLOUR = '68,64,60';

/** The padding of `fitBounds` in the fallback adapter. */
const FIT_PADDING_PX = 48;

/** A row click zooms to level 13 at most; the world is 512 pixels wide at level 0. */
const WORLD_PX_AT_ROW_ZOOM = 512 * 2 ** 13;

/** The application has the same blocks and parcels: only dates depend on the reference date. */
export const SEED = generateSeed({ referenceDate: '2026-06-01' });

/** In pixels of the page. */
export interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export const map = (page: Page) =>
  page.getByRole('region', { name: 'Hartă cu blocuri fizice și parcele' });
export const blocks = (page: Page) => page.getByRole('checkbox', { name: 'Blocuri fizice' });
export const parcels = (page: Page) => page.getByRole('checkbox', { name: 'Parcele' });
export const baseMap = (page: Page, name: string) => page.getByRole('radio', { name });
/** Only the parcel count: other messages have the role "status" too. */
export const parcelCount = (page: Page) => page.getByRole('status').filter({ hasText: /vizibil/ });
export const scale = (page: Page) => map(page).locator('.maplibregl-ctrl-scale');
export const panel = (page: Page, name: string) =>
  page.getByRole(name === 'Tabel parcele' ? 'region' : 'complementary', { name });
export const panelBar = (page: Page, name: string) =>
  page.getByRole('button', { name: `Panou: ${name}` });
export const client = (page: Page, name: string) =>
  page.getByRole('list', { name: 'Ierarhie clienți' }).getByRole('button', { name: `${name}, ` });

export async function box(locator: Locator) {
  const result = await locator.boundingBox();
  if (!result) throw new Error('The element is not visible');
  return result;
}

/** Replaces the base map images with one colour each. */
export async function stubTiles(page: Page) {
  for (const { url, png } of Object.values(TILES)) {
    await page.route(url, (route) =>
      route.fulfill({
        contentType: 'image/png',
        headers: { 'access-control-allow-origin': '*' },
        body: Buffer.from(png, 'base64'),
      }),
    );
  }
}

/** The middle of the map, without labels, legend, buttons, scale bar and credit. */
async function mapClip(page: Page) {
  const { x, y, width, height } = await box(map(page));
  return { x: x + 160, y: y + 10, width: width - 220, height: height - 50 };
}

async function mapImage(page: Page) {
  return (await page.screenshot({ clip: await mapClip(page) })).toString('base64');
}

/** The map image once two in a row are equal. */
export async function settledMapImage(page: Page) {
  let previous = '';
  let current = await mapImage(page);
  await expect(async () => {
    previous = current;
    current = await mapImage(page);
    expect(current === previous).toBe(true);
  }).toPass();
  return current;
}

/** The most common colour of the map, and where the outlines and the highlight are. */
export async function drawnOnMap(page: Page) {
  const png = await settledMapImage(page);
  const { x: clipLeft, y: clipTop } = await mapClip(page);
  return page.evaluate(
    async ({ png, clipLeft, clipTop }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
      if (!context) throw new Error('No canvas');
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, image.width, image.height);

      const colours = new Map<string, number>();
      const points: Record<'parcels' | 'blocks' | 'highlight', { x: number; y: number }[]> = {
        parcels: [],
        blocks: [],
        highlight: [],
      };
      for (let offset = 0; offset < data.length; offset += 4) {
        const [red = 0, green = 0, blue = 0] = data.subarray(offset, offset + 3);
        const colour = [red, green, blue].join();
        colours.set(colour, (colours.get(colour) ?? 0) + 1);
        const pixel = offset / 4;
        const point = {
          x: clipLeft + (pixel % image.width),
          y: clipTop + Math.floor(pixel / image.width),
        };
        // Loose limits, because the outlines are blended with what is under them.
        if (red > 170 && green < 110 && blue > 140) points.parcels.push(point);
        if (red > 170 && green > 130 && blue < 110) points.blocks.push(point);
        if (red < 110 && green > 150 && blue > 180) points.highlight.push(point);
      }
      const edges = (list: { x: number; y: number }[]) =>
        list.length === 0
          ? null
          : list.reduce(
              (found, { x, y }) => ({
                left: Math.min(found.left, x),
                top: Math.min(found.top, y),
                right: Math.max(found.right, x),
                bottom: Math.max(found.bottom, y),
              }),
              { left: Infinity, top: Infinity, right: 0, bottom: 0 },
            );
      return {
        background: [...colours].sort(([, a], [, b]) => b - a)[0]?.[0],
        colours: colours.size,
        parcels: edges(points.parcels),
        blocks: edges(points.blocks),
        highlight: edges(points.highlight),
      };
    },
    { png, clipLeft, clipTop },
  );
}

/** Waits until the map shows this background and only these layers. */
export async function expectDrawn(
  page: Page,
  expected: { background: string; parcels: boolean; blocks: boolean },
) {
  await expect
    .poll(async () => {
      const drawn = await drawnOnMap(page);
      return {
        background: drawn.background,
        parcels: drawn.parcels !== null,
        blocks: drawn.blocks !== null,
      };
    })
    .toEqual(expected);
}

export const zoomOut = (page: Page) => zoom(page, 'Zoom out');
export const zoomIn = (page: Page) => zoom(page, 'Zoom in');

async function zoom(page: Page, button: 'Zoom in' | 'Zoom out') {
  const before = (await scale(page).textContent()) ?? '';
  await map(page).getByRole('button', { name: button }).click();
  await expect(scale(page)).not.toHaveText(before);
  await settledMapImage(page);
}

export async function pan(page: Page) {
  const { x, y, width, height } = await box(map(page));
  const before = await settledMapImage(page);
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + 40, y + height / 2 + 30, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => mapImage(page)).not.toBe(before);
  await settledMapImage(page);
}

export async function openMap(page: Page) {
  await page.goto('/harta');
  await expect(map(page)).toHaveAttribute('data-ready', 'true');
}

/** Web Mercator, 0 to 1 from the west and from the north. */
function mercator(longitude: number, latitude: number) {
  const radians = (latitude * Math.PI) / 180;
  return {
    x: (longitude + 180) / 360,
    y: (1 - Math.log(Math.tan(radians) + 1 / Math.cos(radians)) / Math.PI) / 2,
  };
}

function mercatorArea(geometries: AreaGeometry[]): Area {
  const bounds = boundsOf(geometries);
  if (!bounds) throw new Error('No geometry');
  const [west, south, east, north] = bounds;
  const { x: left, y: top } = mercator(west, north);
  const { x: right, y: bottom } = mercator(east, south);
  return { left, top, right, bottom };
}

export function blockGeometry(blockId: string) {
  const block = SEED.physicalBlocks.find(({ id }) => id === blockId);
  if (!block) throw new Error(`No block ${blockId}`);
  return block.geometry;
}

export function parcelGeometry(number: string) {
  const parcel = SEED.parcels.find((candidate) => candidate.number === number);
  if (!parcel) throw new Error(`No parcel ${number}`);
  return parcel.geometryOriginal;
}

/** The RO identifier codes with parcels in the block, and the boundary of each parcel. */
export function parcelsInBlock(blockId: string) {
  return SEED.parcels
    .filter(({ originalAttributes }) => originalAttributes['BLOC_FIZ'] === blockId)
    .map(({ roIdentifierId, geometryOriginal }) => ({
      roCode: SEED.roIdentifiers.find(({ id }) => id === roIdentifierId)?.code,
      geometry: geometryOriginal,
    }));
}

/**
 * For a map that was fitted to these geometries at its present size, then zoomed out `zoomOuts`
 * times. Returns a function that calculates where the map shows a geometry. It stays correct when
 * a panel collapses, because the map keeps its centre, but not after a pan or another zoom.
 */
export async function fittedView(page: Page, geometries: AreaGeometry[], zoomOuts = 0) {
  const fitted = mercatorArea(geometries);
  const { width, height } = await box(map(page));
  const scaleToFit = Math.min(
    (width - 2 * FIT_PADDING_PX) / (fitted.right - fitted.left),
    (height - 2 * FIT_PADDING_PX) / (fitted.bottom - fitted.top),
  );
  return viewAround(page, fitted, scaleToFit / 2 ** zoomOuts);
}

/**
 * For a map with the middle of this area in its middle. `pixels` is the width of the world.
 * Returns a function that calculates where the map shows a geometry.
 */
function viewAround(page: Page, centred: Area, pixels: number) {
  return async (geometry: AreaGeometry): Promise<Area> => {
    const { x, y, width, height } = await box(map(page));
    const originX = x + width / 2 - ((centred.left + centred.right) / 2) * pixels;
    const originY = y + height / 2 - ((centred.top + centred.bottom) / 2) * pixels;
    const { left, top, right, bottom } = mercatorArea([geometry]);
    return {
      left: originX + left * pixels,
      top: originY + top * pixels,
      right: originX + right * pixels,
      bottom: originY + bottom * pixels,
    };
  };
}

/** For a map that a click on the row of this parcel moved, then zoomed in `zoomIns` times. */
export const rowView = (page: Page, number: string, zoomIns = 0) =>
  viewAround(page, mercatorArea([parcelGeometry(number)]), WORLD_PX_AT_ROW_ZOOM * 2 ** zoomIns);

/** Selects an RO identifier in the tree, which fits the map, and presses "Zoom out". */
export async function fitTo(page: Page, roCode: string, zoomOuts = 0) {
  const ro = SEED.roIdentifiers.find(({ code }) => code === roCode);
  const geometries = SEED.parcels
    .filter(({ roIdentifierId }) => roIdentifierId === ro?.id)
    .map(({ geometryOriginal }) => geometryOriginal);
  await client(page, roCode).click();
  await expect(client(page, roCode)).toHaveAttribute('aria-current', 'true');
  await settledMapImage(page);
  for (let click = 0; click < zoomOuts; click += 1) await zoomOut(page);
  return fittedView(page, geometries, zoomOuts);
}

export async function clickMiddle(page: Page, { left, top, right, bottom }: Area) {
  await page.mouse.click((left + right) / 2, (top + bottom) / 2);
}

const detailValues = (page: Page, title: string) =>
  panel(page, 'Detalii')
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: title, exact: true }) })
    .getByRole('definition');

/** The values in the block details: id, locality and county. */
export const blockDetails = (page: Page) => detailValues(page, 'Bloc fizic');
/** The values in the parcel summary: number, owner, RO identifier, area, crop and status. */
export const parcelSummary = (page: Page) => detailValues(page, 'Parcelă');

export const table = (page: Page) => panel(page, 'Tabel parcele').getByRole('table');
export const tableSearch = (page: Page) => page.getByRole('searchbox', { name: 'Caută în tabel' });
export const tableFilter = (page: Page, name: 'Județ' | 'Cultură' | 'Asigurare') =>
  panel(page, 'Tabel parcele').getByRole('combobox', { name });
/** The rows of parcels, without the column names. */
export const tableRows = (page: Page) => table(page).locator('tbody').getByRole('row');
export const tableRow = (page: Page, number: string) =>
  tableRows(page).filter({ has: page.getByRole('button', { name: number, exact: true }) });

/** The parcel numbers in the table, from top to bottom. */
export async function expectRows(page: Page, numbers: string[]) {
  await expect(tableRows(page).getByRole('button')).toHaveText(numbers);
}

export async function switchAccount(page: Page, userId: string) {
  await page.getByRole('button', { name: /^Cont:/ }).click();
  await page.getByLabel('Cont demo').selectOption(userId);
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Cont demo')).toBeHidden();
}
