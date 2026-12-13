import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import {
  blockDetails,
  blockGeometry,
  blocks,
  clickMiddle,
  expectDrawn,
  fitTo,
  openMap,
  parcels,
  parcelsInBlock,
  stubTiles,
  TILES,
} from '../support/map';

const { Before, Given, When, Then } = createBdd();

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
