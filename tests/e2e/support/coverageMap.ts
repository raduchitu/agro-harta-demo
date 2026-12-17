/**
 * Story 5.6: helpers for the coverage map of the insurance screen. `support/map.ts` is frozen and
 * reads the map screen's region, so the fit math is repeated here for this map.
 */
import { expect, type Page } from '@playwright/test';
import type { AreaGeometry, CoverageStatus } from '@/domain/types';
import { boundsOf } from '@/map/bounds';
import { coverageStyle } from '@/map/layers/insurance';
import { blendedColour } from './colours';
import { box, SEED, type Area } from './map';

/** The padding of `fitBounds` in the fallback adapter. */
const FIT_PADDING_PX = 48;
/** MapLibre rounds each blended layer. */
const COLOUR_TOLERANCE = 3;
const STATUSES: CoverageStatus[] = ['insured', 'uninsured', 'attention'];

export const coverageMap = (page: Page) =>
  page.getByRole('region', { name: 'Harta acoperirii', exact: true });
export const coverageLegend = (page: Page) =>
  page.getByRole('region', { name: 'Legendă', exact: true });
export const chart = (page: Page, name: 'client' | 'cultura curentă') =>
  page
    .getByRole('main')
    .getByRole('list', { name: `Suprafață asigurată și neasigurată pe ${name}`, exact: true });
/** A bar that sets a filter, by the name at its start. */
export const bar = (page: Page, chartName: 'client' | 'cultura curentă', name: string) =>
  chart(page, chartName).getByRole('button', { name, exact: false });

/** Each bar as `name | hectares text`, from top to bottom. */
export const barTexts = (page: Page, chartName: 'client' | 'cultura curentă') =>
  chart(page, chartName)
    .getByRole('listitem')
    .evaluateAll((items) =>
      items.map((item) =>
        [...(item.firstElementChild?.children ?? [])]
          .map(({ textContent }) => textContent)
          .filter((text) => text !== '')
          .join(' | '),
      ),
    );

/** `Name | 1,00 ha asigurate, 2,00 ha neasigurate`. */
export const barText = (name: string, insured: string, uninsured: string) =>
  `${name} | ${insured} ha asigurate, ${uninsured} ha neasigurate`;

/** The imported boundaries of these parcels, by number. */
export const geometriesOf = (numbers: string[]) =>
  SEED.parcels
    .filter(({ number }) => numbers.includes(number))
    .map(({ geometryOriginal }) => geometryOriginal);

/** The imported boundaries of the parcels of a company or farmer. */
export function ownerGeometries(kind: 'company' | 'farmer', id: string): AreaGeometry[] {
  const roIds = new Set(
    SEED.roIdentifiers
      .filter(({ owner }) => owner.kind === kind && owner.id === id)
      .map(({ id: roId }) => roId),
  );
  return SEED.parcels
    .filter(({ roIdentifierId }) => roIds.has(roIdentifierId))
    .map(({ geometryOriginal }) => geometryOriginal);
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

/**
 * For the coverage map fitted to these geometries. Returns a function that calculates where the
 * map shows a geometry, in pixels of the page.
 */
export async function fittedView(page: Page, geometries: AreaGeometry[]) {
  const fitted = mercatorArea(geometries);
  const { x, y, width, height } = await box(coverageMap(page));
  const pixels = Math.min(
    (width - 2 * FIT_PADDING_PX) / (fitted.right - fitted.left),
    (height - 2 * FIT_PADDING_PX) / (fitted.bottom - fitted.top),
  );
  const originX = x + width / 2 - ((fitted.left + fitted.right) / 2) * pixels;
  const originY = y + height / 2 - ((fitted.top + fitted.bottom) / 2) * pixels;
  return (geometry: AreaGeometry[]): Area => {
    const { left, top, right, bottom } = mercatorArea(geometry);
    return {
      left: originX + left * pixels,
      top: originY + top * pixels,
      right: originX + right * pixels,
      bottom: originY + bottom * pixels,
    };
  };
}

/** The area that the map shows these geometries in, once fitted to them. */
export const fittedArea = async (page: Page, geometries: AreaGeometry[]) =>
  (await fittedView(page, geometries))(geometries);

async function mapImage(page: Page) {
  const { x, y, width, height } = await box(coverageMap(page));
  return (await page.screenshot({ clip: { x, y, width, height } })).toString('base64');
}

/** The map image once two in a row are equal. */
async function settledImage(page: Page) {
  let previous = '';
  let current = await mapImage(page);
  await expect(async () => {
    previous = current;
    current = await mapImage(page);
    expect(current === previous).toBe(true);
  }).toPass();
  return current;
}

/**
 * The most common colour of the coverage map, where it shows parcel outlines, and which statuses it
 * shows: each status's fill over the satellite tile.
 */
export async function drawnOnCoverageMap(page: Page) {
  const png = await settledImage(page);
  const { x: mapLeft, y: mapTop } = await box(coverageMap(page));
  const colours = STATUSES.map((status) => blendedColour([coverageStyle(status)]));
  const found = await page.evaluate(
    async ({ png, colours, tolerance }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
      if (!context) throw new Error('No canvas');
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, image.width, image.height);
      const counts = new Map<string, number>();
      const outline = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
      const seen = colours.map(() => false);
      for (let offset = 0; offset < data.length; offset += 4) {
        const [red = 0, green = 0, blue = 0] = data.subarray(offset, offset + 3);
        const key = [red, green, blue].join();
        counts.set(key, (counts.get(key) ?? 0) + 1);
        colours.forEach((colour, index) => {
          if (
            [red, green, blue].every((value, i) => Math.abs(value - (colour[i] ?? 0)) <= tolerance)
          )
            seen[index] = true;
        });
        // The magenta outline, loosely, because it is blended with what is under it.
        if (red > 170 && green < 110 && blue > 140) {
          const x = (offset / 4) % image.width;
          const y = Math.floor(offset / 4 / image.width);
          outline.left = Math.min(outline.left, x);
          outline.top = Math.min(outline.top, y);
          outline.right = Math.max(outline.right, x);
          outline.bottom = Math.max(outline.bottom, y);
        }
      }
      return {
        background: [...counts].sort(([, a], [, b]) => b - a)[0]?.[0],
        outline: outline.right < 0 ? null : outline,
        seen,
      };
    },
    { png, colours, tolerance: COLOUR_TOLERANCE },
  );
  return {
    background: found.background,
    outline: found.outline && {
      left: mapLeft + found.outline.left,
      top: mapTop + found.outline.top,
      right: mapLeft + found.outline.right,
      bottom: mapTop + found.outline.bottom,
    },
    statuses: STATUSES.filter((_, index) => found.seen[index]),
  };
}

/** Half the outline's width, its blending, and the rounding of the pixels. */
const EXTENT_TOLERANCE_PX = 3;

/** The edges where the parcel outlines miss the area of these parcels after a fit. */
async function misfit(page: Page, geometries: AreaGeometry[]) {
  const expected = await fittedArea(page, geometries);
  const { outline } = await drawnOnCoverageMap(page);
  if (!outline) return 'no parcel';
  const edges = ['left', 'top', 'right', 'bottom'] as const;
  return edges.filter((edge) => Math.abs(outline[edge] - expected[edge]) > EXTENT_TOLERANCE_PX);
}

/** The parcel outlines fill exactly this area of the map: the map fits these parcels. */
export async function expectInView(page: Page, geometries: AreaGeometry[]) {
  await expect.poll(() => misfit(page, geometries)).toEqual([]);
}

/** The map no longer shows these parcels as fitted, for example after a zoom. */
export async function expectNotFitted(page: Page, geometries: AreaGeometry[]) {
  await expect.poll(() => misfit(page, geometries)).not.toEqual([]);
}

/** The colour of each part of each bar, as the browser computes it: `rgb(22, 163, 74)`. */
export const segmentColours = (page: Page, chartName: 'client' | 'cultura curentă', name: string) =>
  bar(page, chartName, name)
    .locator('[aria-hidden="true"] > span')
    .evaluateAll((segments) =>
      segments.map((segment) => getComputedStyle(segment).getPropertyValue('background-color')),
    );

/** `#16a34a` as the browser writes it: `rgb(22, 163, 74)`. */
export function rgb(hex: string): string {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16),
  );
  return `rgb(${String(red)}, ${String(green)}, ${String(blue)})`;
}

/** The parcel number on the "General" tab of the details screen. */
export const generalNumber = (page: Page) =>
  page
    .getByRole('main')
    .getByRole('tabpanel', { name: 'General' })
    .locator('dt:text-is("Număr") + dd');
