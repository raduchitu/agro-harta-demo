import { expect, test, type Locator, type Page } from '@playwright/test';

// One-colour tiles, so that a test can tell the base map from the layers.
const TILES = {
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
const PLAIN_COLOUR = '68,64,60';
const PANELS = ['Clienți și straturi', 'Tabel parcele', 'Parcela selectată'] as const;
/** Two upright bars, and the one above the table. */
const BARS_PX = { width: 48, height: 24 };

const map = (page: Page) =>
  page.getByRole('region', { name: 'Hartă cu blocuri fizice și parcele' });
const layerToggles = (page: Page) =>
  page.getByRole('group', { name: 'Straturi' }).getByRole('checkbox');
const blocks = (page: Page) => page.getByRole('checkbox', { name: 'Blocuri fizice' });
const parcels = (page: Page) => page.getByRole('checkbox', { name: 'Parcele' });
const baseMap = (page: Page, name: string) => page.getByRole('radio', { name });
const parcelCount = (page: Page) => page.getByRole('status');
const legend = (page: Page) => page.getByRole('region', { name: 'Legendă' });
const credit = (page: Page) => map(page).locator('.maplibregl-ctrl-attrib');
const scale = (page: Page) => map(page).locator('.maplibregl-ctrl-scale');
const panel = (page: Page, name: string) =>
  page.getByRole(name === 'Tabel parcele' ? 'region' : 'complementary', { name });
const panelBar = (page: Page, name: string) => page.getByRole('button', { name: `Panou: ${name}` });
const client = (page: Page, name: string) =>
  page.getByRole('list', { name: 'Ierarhie clienți' }).getByRole('button', { name: `${name}, ` });

async function box(locator: Locator) {
  const result = await locator.boundingBox();
  if (!result) throw new Error('The element is not visible');
  return result;
}

/** The middle of the map, without labels, legend, buttons, scale bar and credit. */
async function mapImage(page: Page) {
  const { x, y, width, height } = await box(map(page));
  const clip = { x: x + 160, y: y + 10, width: width - 220, height: height - 50 };
  return (await page.screenshot({ clip })).toString('base64');
}

/** The map image once two in a row are equal. */
async function settledMapImage(page: Page) {
  let previous = '';
  let current = await mapImage(page);
  await expect(async () => {
    previous = current;
    current = await mapImage(page);
    expect(current === previous).toBe(true);
  }).toPass();
  return current;
}

/** The most common colour of the map, and where the parcel and block outlines are. */
async function drawnOnMap(page: Page) {
  return page.evaluate(
    async (png) => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
      if (!context) throw new Error('No canvas');
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, image.width, image.height);

      const colours = new Map<string, number>();
      const points: Record<'parcels' | 'blocks', { x: number; y: number }[]> = {
        parcels: [],
        blocks: [],
      };
      for (let offset = 0; offset < data.length; offset += 4) {
        const [red = 0, green = 0, blue = 0] = data.subarray(offset, offset + 3);
        const colour = [red, green, blue].join();
        colours.set(colour, (colours.get(colour) ?? 0) + 1);
        const pixel = offset / 4;
        const point = { x: pixel % image.width, y: Math.floor(pixel / image.width) };
        // Loose limits, because the outlines are blended with what is under them.
        if (red > 170 && green < 110 && blue > 140) points.parcels.push(point);
        if (red > 170 && green > 130 && blue < 110) points.blocks.push(point);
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
      };
    },
    await settledMapImage(page),
  );
}

/** Waits until the map shows this background and only these layers. */
async function expectDrawn(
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

async function zoomOut(page: Page) {
  const before = (await scale(page).textContent()) ?? '';
  await map(page).getByRole('button', { name: 'Zoom out' }).click();
  await expect(scale(page)).not.toHaveText(before);
  await settledMapImage(page);
}

async function pan(page: Page) {
  const { x, y, width, height } = await box(map(page));
  const before = await settledMapImage(page);
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + 40, y + height / 2 + 30, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => mapImage(page)).not.toBe(before);
  await settledMapImage(page);
}

async function openMap(page: Page) {
  await page.goto('/harta');
  await expect(map(page)).toHaveAttribute('data-ready', 'true');
}

async function expectStartState(page: Page) {
  await expect(baseMap(page, 'Satelit')).toBeChecked();
  for (const name of PANELS) {
    await expect(panel(page, name)).toBeVisible();
    await expect(panelBar(page, name)).toHaveAttribute('aria-expanded', 'true');
  }
}

test.beforeEach(async ({ page }) => {
  for (const { url, png } of Object.values(TILES)) {
    await page.route(url, (route) =>
      route.fulfill({
        contentType: 'image/png',
        headers: { 'access-control-allow-origin': '*' },
        body: Buffer.from(png, 'base64'),
      }),
    );
  }
  await openMap(page);
});

test('the screen opens with satellite view, open panels and two layer toggles', async ({
  page,
}) => {
  await expectStartState(page);
  await expect(layerToggles(page)).toHaveCount(2);
  await expect(blocks(page)).toBeChecked();
  await expect(parcels(page)).toBeChecked();
});

test('each combination of toggles draws only its layers and does not move the map', async ({
  page,
}) => {
  // Away from the fitted view, so that a new fit would show.
  await zoomOut(page);
  const background = TILES.satellite.colour;
  await expectDrawn(page, { background, parcels: true, blocks: true });
  const bothOn = await settledMapImage(page);

  await blocks(page).uncheck();
  await expectDrawn(page, { background, parcels: true, blocks: false });
  await parcels(page).uncheck();
  await expectDrawn(page, { background, parcels: false, blocks: false });
  expect((await drawnOnMap(page)).colours).toBe(1);
  await blocks(page).check();
  await expectDrawn(page, { background, parcels: false, blocks: true });
  await parcels(page).check();
  await expectDrawn(page, { background, parcels: true, blocks: true });
  expect((await settledMapImage(page)) === bothOn).toBe(true);
});

test('the parcel count is hidden while the parcel layer is off', async ({ page }) => {
  await expect(parcelCount(page)).toHaveText('40 de parcele vizibile');
  await parcels(page).uncheck();
  await expect(parcelCount(page)).toHaveCount(0);
  await client(page, 'Agro Farm SRL (demo)').click();
  await expect(client(page, 'Agro Farm SRL (demo)')).toHaveAttribute('aria-current', 'true');
  await expect(parcelCount(page)).toHaveCount(0);
  await parcels(page).check();
  await expect(parcelCount(page)).toHaveText('10 parcele vizibile');
});

test('the base map switches between satellite, street and off under the same layers', async ({
  page,
}) => {
  const layers = { parcels: true, blocks: true };
  await expect(credit(page)).toContainText('Esri');
  await baseMap(page, 'Străzi').check();
  await expect(credit(page)).toContainText('OpenStreetMap');
  await expect(credit(page)).not.toContainText('Esri');
  await expectDrawn(page, { background: TILES.street.colour, ...layers });

  await baseMap(page, 'Satelit').check();
  await expect(credit(page)).toContainText('Esri');
  await expect(credit(page)).not.toContainText('OpenStreetMap');
  await expectDrawn(page, { background: TILES.satellite.colour, ...layers });

  await baseMap(page, 'Fără').check();
  await expect(credit(page)).not.toContainText(/Esri|OpenStreetMap/);
  await expectDrawn(page, { background: PLAIN_COLOUR, ...layers });

  await baseMap(page, 'Străzi').check();
  await expectDrawn(page, { background: TILES.street.colour, ...layers });
});

test('a base map change keeps the area and the zoom', async ({ page }) => {
  await client(page, 'RO900000008').click();
  await zoomOut(page);
  await pan(page);
  const scaleText = (await scale(page).textContent()) ?? '';
  const before = (await drawnOnMap(page)).parcels;
  if (!before) throw new Error('No parcel in view');

  for (const [name, background] of [
    ['Străzi', TILES.street.colour],
    ['Fără', PLAIN_COLOUR],
  ] as const) {
    await baseMap(page, name).check();
    await expectDrawn(page, { background, parcels: true, blocks: true });
    await expect(scale(page)).toHaveText(scaleText);
    const after = (await drawnOnMap(page)).parcels;
    for (const edge of ['left', 'top', 'right', 'bottom'] as const) {
      // Blending with another background can move the detected edge by a pixel.
      expect(Math.abs((after?.[edge] ?? Infinity) - before[edge])).toBeLessThanOrEqual(1);
    }
  }
});

test('the layers are drawn without base map images', async ({ page }) => {
  for (const { url } of Object.values(TILES)) {
    await page.route(url, (route) => route.abort());
  }
  await page.reload();
  await baseMap(page, 'Străzi').check();
  await expectDrawn(page, { background: PLAIN_COLOUR, parcels: true, blocks: true });
});

test('the legend shows a name and a sample for each visible layer', async ({ page }) => {
  const entries = legend(page).getByRole('listitem');
  await expect(entries).toHaveText(['Blocuri fizice', 'Parcele']);
  await expect(entries.locator('svg')).toHaveCount(2);
  await blocks(page).uncheck();
  await expect(entries).toHaveText(['Parcele']);
  await parcels(page).uncheck();
  await expect(entries).toHaveCount(0);
});

test('the map grows into the space of a collapsed panel and gives it back', async ({ page }) => {
  const canvas = map(page).locator('canvas');
  const before = await box(canvas);
  for (const name of PANELS) {
    const { width, height } = await box(panel(page, name));
    const grown =
      name === 'Tabel parcele'
        ? { width: before.width, height: before.height + height }
        : { width: before.width + width, height: before.height };

    await panelBar(page, name).click();
    await expect(panel(page, name)).toBeHidden();
    await expect(panelBar(page, name)).toHaveAttribute('aria-expanded', 'false');
    await expect.poll(() => box(canvas)).toMatchObject(grown);

    await panelBar(page, name).click();
    await expect(panel(page, name)).toBeVisible();
    await expect.poll(() => box(canvas)).toEqual(before);
  }
});

test('with all panels collapsed the map fills the screen and stays usable', async ({ page }) => {
  for (const name of PANELS) await panelBar(page, name).click();
  const main = await box(page.getByRole('main'));
  await expect
    .poll(() => box(map(page).locator('canvas')))
    .toMatchObject({
      width: main.width - BARS_PX.width,
      height: main.height - BARS_PX.height,
    });
  await zoomOut(page);
  await pan(page);

  const demoMap = page.getByText('Hartă demo', { exact: true });
  const zoomButtons = map(page).locator('.maplibregl-ctrl-group');
  for (const name of PANELS) await panelBar(page, name).click();
  for (const choice of ['Satelit', 'Străzi', 'Fără']) {
    await baseMap(page, choice).check();
    for (const name of PANELS) await panelBar(page, name).click();
    await expect(page.getByText('Date demonstrative', { exact: true })).toBeVisible();
    await expect(demoMap).toBeVisible();
    const legendBox = await box(legend(page));
    for (const other of [demoMap, parcelCount(page), zoomButtons, scale(page), credit(page)]) {
      const { x, y, width, height } = await box(other);
      const apart =
        x >= legendBox.x + legendBox.width ||
        legendBox.x >= x + width ||
        y >= legendBox.y + legendBox.height ||
        legendBox.y >= y + height;
      expect(apart).toBe(true);
    }
    for (const name of PANELS) await panelBar(page, name).click();
  }
});

test('a collapsed panel keeps its content', async ({ page }) => {
  const holding = page.getByRole('button', { name: 'Conținut: Agro Group Câmpia (demo)' });
  await holding.click();
  await panelBar(page, 'Clienți și straturi').click();
  await expect(holding).toBeHidden();
  await panelBar(page, 'Clienți și straturi').click();
  await expect(holding).toHaveAttribute('aria-expanded', 'false');
  await expect(client(page, 'Agro Farm SRL (demo)')).toHaveCount(0);
});

test('leaving the screen resets the base map and the panels, not the layers', async ({ page }) => {
  await baseMap(page, 'Străzi').check();
  await blocks(page).uncheck();
  await panelBar(page, 'Clienți și straturi').click();
  await expect(panel(page, 'Clienți și straturi')).toBeHidden();

  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  await nav.getByRole('link', { name: 'Clienți', exact: true }).click();
  await nav.getByRole('link', { name: 'Hartă', exact: true }).click();
  await expectStartState(page);
  await expectDrawn(page, { background: TILES.satellite.colour, parcels: true, blocks: false });
  await expect(blocks(page)).not.toBeChecked();
  await expect(parcels(page)).toBeChecked();
});

test('an account switch keeps the layer choices and a reload resets them', async ({ page }) => {
  await blocks(page).uncheck();
  await page.getByRole('button', { name: /^Cont:/ }).click();
  await page.getByLabel('Cont demo').selectOption('user-farmer');
  await page.keyboard.press('Escape');
  await expect(parcelCount(page)).toHaveText('4 parcele vizibile');
  await expect(blocks(page)).not.toBeChecked();

  await page.reload();
  await expect(blocks(page)).toBeChecked();
  await expect(parcels(page)).toBeChecked();
});

test('the keyboard alone sets layers, base map and panels', async ({ page }) => {
  const tabTo = async (target: Locator) => {
    // More than the controls between any two targets.
    for (let presses = 0; presses < 15; presses += 1) {
      await page.keyboard.press('Tab');
      if (await target.evaluate((element) => element === document.activeElement)) return;
    }
    throw new Error('Tab does not reach the control');
  };

  await client(page, 'RO900000008').focus();
  await page.keyboard.press('Tab');
  await expect(blocks(page)).toBeFocused();
  await page.keyboard.press('Space');
  await expect(blocks(page)).not.toBeChecked();

  await tabTo(baseMap(page, 'Satelit'));
  await page.keyboard.press('ArrowDown');
  await expect(baseMap(page, 'Străzi')).toBeChecked();
  await expect(credit(page)).toContainText('OpenStreetMap');

  for (const name of PANELS) {
    await tabTo(panelBar(page, name));
    for (const [key, expanded] of [
      ['Enter', 'false'],
      ['Space', 'true'],
    ] as const) {
      await page.keyboard.press(key);
      await expect(panelBar(page, name)).toHaveAttribute('aria-expanded', expanded);
      await expect(panelBar(page, name)).toBeFocused();
    }
  }
});
