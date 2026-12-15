import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import {
  cornersOnMap,
  drag,
  moved,
  savedPointsOnMap,
  saveEdit,
  startEdit,
} from '../support/boundary';
import { drawnOnMap, openMap, tableRow } from '../support/map';

const { When, Then } = createBdd();

/** Belongs to "Ion Popescu" in the demo data. */
const OWNED_PARCEL = '019';
const MOVE_PX = 40;
/** The mouse has whole pixels, and the map can round its centre. */
const POINT_TOLERANCE_PX = 1.5;
/** Half of the highlight's width on each side, and the blending at its edge. */
const HIGHLIGHT_TOLERANCE_PX = 10;

When('I edit the boundary of an owned parcel', async ({ page }) => {
  await openMap(page);
  await startEdit(page, OWNED_PARCEL);
  const { nw } = await cornersOnMap(page, OWNED_PARCEL);
  await drag(page, nw, moved(nw, -MOVE_PX, 0));
});

When('I save the boundary', async ({ page }) => {
  await saveEdit(page);
});

Then('the parcel keeps the edited boundary after a page reload', async ({ page }) => {
  const { se, nw } = await cornersOnMap(page, OWNED_PARCEL);
  await openMap(page);
  const distances = (await savedPointsOnMap(page, OWNED_PARCEL)).map(({ x, y }) =>
    Math.hypot(x - (nw.x - MOVE_PX), y - nw.y),
  );
  expect(Math.min(...distances)).toBeLessThan(POINT_TOLERANCE_PX);

  // The map draws it too: the highlight is as wide as the edited boundary.
  await tableRow(page, OWNED_PARCEL).getByRole('button').click();
  const { ne } = await cornersOnMap(page, OWNED_PARCEL);
  const editedWidth = Math.max(se.x, ne.x) - (nw.x - MOVE_PX);
  await expect
    .poll(async () => {
      const { highlight } = await drawnOnMap(page);
      return highlight ? Math.abs(highlight.right - highlight.left - editedWidth) : Infinity;
    })
    .toBeLessThan(HIGHLIGHT_TOLERANCE_PX);
});
