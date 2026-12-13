import { expect, test, type Page } from '@playwright/test';
import {
  baseMap,
  blockDetails,
  blockGeometry,
  blocks,
  box,
  clickMiddle,
  client,
  drawnOnMap,
  fitTo,
  map,
  openMap,
  pan,
  panel,
  panelBar,
  parcelCount,
  parcels,
  parcelsInBlock,
  settledMapImage,
  stubTiles,
  zoomOut,
  type Area,
} from './support/map';

const IL_0001 = ['IL-0001', 'Amara', 'Ialomița'];
const IL_0003 = ['IL-0003', 'Grivița', 'Ialomița'];
const IL_0004 = ['IL-0004', 'Căzănești', 'Ialomița'];

/** Ion Popescu: parcels in the east of IL-0001 and in all of IL-0003. */
const FARMER_RO = 'RO900000006';
/** Has the parcels in the west of IL-0001. */
const NEIGHBOUR_RO = 'RO900000001';
/** Half of the highlight's width, and the blending at its edge. */
const HIGHLIGHT_TOLERANCE_PX = 5;

function parcelInIl0001(roCode: string) {
  const parcel = parcelsInBlock('IL-0001').find((candidate) => candidate.roCode === roCode);
  if (!parcel) throw new Error(`No parcel of ${roCode} in IL-0001`);
  return parcel.geometry;
}

/** The highlight surrounds this area and nothing else. */
async function expectHighlight(page: Page, area: Area) {
  await expect
    .poll(async () => {
      const { highlight } = await drawnOnMap(page);
      if (!highlight) return 'no highlight';
      const edges = ['left', 'top', 'right', 'bottom'] as const;
      return edges.filter(
        (edge) => Math.abs(highlight[edge] - area[edge]) > HIGHLIGHT_TOLERANCE_PX,
      );
    })
    .toEqual([]);
}

async function expectNoBlock(page: Page) {
  await expect(blockDetails(page)).toHaveCount(0);
  await expect(panel(page, 'Detalii')).toContainText('Nicio parcelă selectată');
  await expect.poll(async () => (await drawnOnMap(page)).highlight).toBeNull();
}

/** Selects IL-0001 in a view that also shows IL-0003. */
async function selectIl0001(page: Page) {
  const areaOf = await fitTo(page, FARMER_RO);
  const area = await areaOf(blockGeometry('IL-0001'));
  await clickMiddle(page, area);
  await expect(blockDetails(page)).toHaveText(IL_0001);
  return { areaOf, area };
}

async function switchAccount(page: Page, userId: string) {
  await page.getByRole('button', { name: /^Cont:/ }).click();
  await page.getByLabel('Cont demo').selectOption(userId);
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Cont demo')).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
  await openMap(page);
});

test('a click on a block shows its details and highlights only that block', async ({ page }) => {
  await parcels(page).uncheck();
  await expectNoBlock(page);
  const { areaOf, area } = await selectIl0001(page);
  await expectHighlight(page, area);

  const other = await areaOf(blockGeometry('IL-0003'));
  await clickMiddle(page, other);
  await expect(blockDetails(page)).toHaveText(IL_0003);
  await expectHighlight(page, other);
});

test('a block without parcels can be selected while both layers are on', async ({ page }) => {
  const areaOf = await fitTo(page, FARMER_RO, 2);
  await clickMiddle(page, await areaOf(blockGeometry('IL-0004')));
  await expect(blockDetails(page)).toHaveText(IL_0004);
});

test('the highlight is visible around parcels on each base map', async ({ page }) => {
  await parcels(page).uncheck();
  const areaOf = await fitTo(page, FARMER_RO);
  const area = await areaOf(blockGeometry('IL-0003'));
  await clickMiddle(page, area);
  await parcels(page).check();
  for (const name of ['Satelit', 'Străzi', 'Fără']) {
    await baseMap(page, name).check();
    await expectHighlight(page, area);
  }
});

test('each click on a block opens the collapsed right panel', async ({ page }) => {
  const areaOf = await fitTo(page, FARMER_RO);
  for (let click = 0; click < 2; click += 1) {
    await panelBar(page, 'Detalii').click();
    await expect(panel(page, 'Detalii')).toBeHidden();
    await settledMapImage(page);
    await clickMiddle(page, await areaOf(blockGeometry('IL-0001')));
    await expect(panel(page, 'Detalii')).toBeVisible();
    await expect(panelBar(page, 'Detalii')).toHaveAttribute('aria-expanded', 'true');
    await expect(blockDetails(page)).toHaveText(IL_0001);
  }
});

test('a double-click on a block keeps it selected while the right panel opens', async ({
  page,
}) => {
  await parcels(page).uncheck();
  const areaOf = await fitTo(page, FARMER_RO);
  await panelBar(page, 'Detalii').click();
  await expect(panel(page, 'Detalii')).toBeHidden();
  await settledMapImage(page);

  const { left, top, right, bottom } = await areaOf(blockGeometry('IL-0001'));
  await page.mouse.move((left + right) / 2, (top + bottom) / 2);
  for (const clickCount of [1, 2]) {
    await page.mouse.down({ clickCount });
    await page.mouse.up({ clickCount });
    // Long enough for the panel to open and move the map under the pointer.
    await page.waitForTimeout(200);
  }
  await settledMapImage(page);
  await expect(blockDetails(page)).toHaveText(IL_0001);
});

test('a click on a visible parcel clears the block, a hidden parcel does not count', async ({
  page,
}) => {
  await parcels(page).uncheck();
  const { areaOf } = await selectIl0001(page);
  const parcel = await areaOf(parcelInIl0001(FARMER_RO));
  await parcels(page).check();
  await settledMapImage(page);
  await clickMiddle(page, parcel);
  await expectNoBlock(page);

  await parcels(page).uncheck();
  await settledMapImage(page);
  await clickMiddle(page, parcel);
  await expect(blockDetails(page)).toHaveText(IL_0001);
});

test("a click on another client's parcel shows the farmer only the block", async ({ page }) => {
  await switchAccount(page, 'user-farmer');
  const areaOf = await fitTo(page, FARMER_RO);
  await clickMiddle(page, await areaOf(parcelInIl0001(NEIGHBOUR_RO)));
  await expect(blockDetails(page)).toHaveText(IL_0001);
  await expect(page.getByText(NEIGHBOUR_RO)).toHaveCount(0);
});

test('a click outside all polygons clears the block and keeps the panel open', async ({ page }) => {
  await selectIl0001(page);
  const { x, y, width, height } = await box(map(page));
  // East of both blocks; the next block is far outside this view.
  await page.mouse.click(x + width - 100, y + height / 2);
  await expectNoBlock(page);
  await expect(panel(page, 'Detalii')).toBeVisible();
});

test('turning the blocks off clears the block and turning them on does not restore it', async ({
  page,
}) => {
  const { area } = await selectIl0001(page);
  await blocks(page).uncheck();
  await expectNoBlock(page);
  await clickMiddle(page, area);
  await expectNoBlock(page);
  await blocks(page).check();
  await expectNoBlock(page);
});

test('dragging and zooming keep the block', async ({ page }) => {
  await selectIl0001(page);
  for (const move of [pan, zoomOut]) {
    await move(page);
    await expect(blockDetails(page)).toHaveText(IL_0001);
    expect((await drawnOnMap(page)).highlight).not.toBeNull();
  }
});

test('a demo reset, an account switch and a reload clear the block', async ({ page }) => {
  await selectIl0001(page);
  await page.getByRole('button', { name: /^Cont:/ }).click();
  await page.getByRole('button', { name: 'Resetează datele demo' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Resetează' }).click();
  await expectNoBlock(page);

  await selectIl0001(page);
  await switchAccount(page, 'user-farmer');
  await expectNoBlock(page);

  await selectIl0001(page);
  await page.reload();
  await expect(map(page)).toHaveAttribute('data-ready', 'true');
  await expectNoBlock(page);
});

test('the client filter keeps the block', async ({ page }) => {
  const { area } = await selectIl0001(page);
  await client(page, 'RO900000008').click();
  await expect(parcelCount(page)).toHaveText('2 parcele vizibile');
  await expect(blockDetails(page)).toHaveText(IL_0001);

  await client(page, FARMER_RO).click();
  await expectHighlight(page, area);
});

test('the block is still selected after a visit to another screen', async ({ page }) => {
  const { area } = await selectIl0001(page);
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  await nav.getByRole('link', { name: 'Clienți', exact: true }).click();
  await expect(map(page)).toHaveCount(0);
  await nav.getByRole('link', { name: 'Hartă', exact: true }).click();
  await expect(blockDetails(page)).toHaveText(IL_0001);
  await expectHighlight(page, area);
});
