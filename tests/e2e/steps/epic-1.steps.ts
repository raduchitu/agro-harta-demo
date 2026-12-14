import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import {
  blockDetails,
  blockGeometry,
  blocks,
  clickMiddle,
  drawnOnMap,
  expectDrawn,
  expectRows,
  fittedView,
  fitTo,
  openMap,
  parcels,
  parcelCount,
  parcelsInBlock,
  SEED,
  stubTiles,
  tableRows,
  tableSearch,
  TILES,
  zoomOut,
} from '../support/map';

const { Before, Given, When, Then } = createBdd();

/** Enough to show the blocks of other clients around the farmer's parcels. */
const ZOOM_OUTS = 3;
/** The width of an outline, and the blending at its edge. */
const OUTLINE_TOLERANCE_PX = 5;

Before({ tags: '@epic-1' }, async ({ page }) => {
  await stubTiles(page);
});

Given('no layer is active on the map', async ({ page }) => {
  await openMap(page);
  await blocks(page).uncheck();
  await parcels(page).uncheck();
});

When('I activate the physical blocks layer', async ({ page }) => {
  await blocks(page).check();
});

When('I click the block {string}', async ({ page }, blockId: string) => {
  // A block is only a few pixels wide until the map fits a client who works in it.
  const roCode = parcelsInBlock(blockId)[0]?.roCode;
  if (!roCode) throw new Error(`No client works in the block ${blockId}`);
  const areaOf = await fitTo(page, roCode);
  await clickMiddle(page, await areaOf(blockGeometry(blockId)));
});

Then(
  'I see the block id {string}, the locality {string} and the county {string}',
  async ({ page }, blockId: string, locality: string, county: string) => {
    await expect(blockDetails(page)).toHaveText([blockId, locality, county]);
  },
);

When('I activate the client parcels layer', async ({ page }) => {
  await parcels(page).check();
});

Then('the map shows physical blocks and client parcels together', async ({ page }) => {
  await expectDrawn(page, { background: TILES.satellite.colour, parcels: true, blocks: true });
});

Then(
  'the map, the table and the client tree show only the parcels of {string}',
  async ({ page }, farmer: string) => {
    const owner = SEED.farmers.find(({ name }) => name === `${farmer} (demo)`);
    const ros = SEED.roIdentifiers.filter(({ owner: { id } }) => id === owner?.id);
    const owned = SEED.parcels.filter(({ roIdentifierId }) =>
      ros.some(({ id }) => id === roIdentifierId),
    );
    const numbers = owned.map(({ number }) => number);
    const count = `${String(numbers.length)} parcele`;

    await openMap(page);
    await expect(parcelCount(page)).toHaveText(`${count} vizibile`);
    await expectRows(page, numbers);
    const tree = page.getByRole('list', { name: 'Ierarhie clienți' });
    await expect(tree.getByRole('button', { name: /parcel/ })).toHaveCount(1 + ros.length);
    await expect(tree.getByRole('button', { name: `${farmer} (demo), ${count}` })).toBeVisible();

    // At the opening zoom no parcel of another client would be drawn outside the farmer's parcels.
    const geometries = owned.map(({ geometryOriginal }) => geometryOriginal);
    for (let click = 0; click < ZOOM_OUTS; click += 1) await zoomOut(page);
    const areaOf = await fittedView(page, geometries, ZOOM_OUTS);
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
  },
);

Then(
  'I cannot open the parcel {string} of another client',
  async ({ page }, parcelNumber: string) => {
    await tableSearch(page).fill(parcelNumber);
    await expect(tableRows(page)).toHaveCount(0);
  },
);
