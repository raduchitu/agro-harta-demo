/** Helpers that check the colour of a parcel on the map. */
import { expect, type Page } from '@playwright/test';
import type { PolygonStyle } from '@/map';
import { parcelGeometry, rowView, settledMapImage, TILES, type Area } from './map';

/** MapLibre rounds each blended layer. */
const COLOUR_TOLERANCE = 3;

/** The colour in the middle of this area, once the map stands still. */
async function colourInMiddle(page: Page, { left, top, right, bottom }: Area): Promise<number[]> {
  await settledMapImage(page);
  const clip = {
    x: Math.round((left + right) / 2),
    y: Math.round((top + bottom) / 2),
    width: 1,
    height: 1,
  };
  const png = (await page.screenshot({ clip })).toString('base64');
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const context = new OffscreenCanvas(1, 1).getContext('2d');
    if (!context) throw new Error('No canvas');
    context.drawImage(image, 0, 0);
    return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  }, png);
}

/** The satellite tile under these fills, from bottom to top. */
export function blendedColour(styles: PolygonStyle[]): number[] {
  return styles.reduce(
    (under, { fill, fillOpacity }) =>
      under.map((value, channel) => {
        const over = Number.parseInt(fill.slice(1 + 2 * channel, 3 + 2 * channel), 16);
        return over * fillOpacity + value * (1 - fillOpacity);
      }),
    TILES.satellite.colour.split(',').map(Number),
  );
}

/**
 * The middle of the parcel has the colour of these fills over the satellite tile, from bottom to
 * top. A click on the row of `centred`, by default the parcel itself, must have moved the map.
 */
export async function expectColour(
  page: Page,
  number: string,
  styles: PolygonStyle[],
  centred = number,
) {
  const expected = blendedColour(styles);
  await expect
    .poll(async () => {
      const area = await rowView(page, centred)(parcelGeometry(number));
      const colour = await colourInMiddle(page, area);
      return Math.max(...colour.map((value, i) => Math.abs(value - (expected[i] ?? Infinity))));
    })
    .toBeLessThanOrEqual(COLOUR_TOLERANCE);
}
