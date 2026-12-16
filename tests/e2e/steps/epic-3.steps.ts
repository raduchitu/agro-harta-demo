import { expect, type Page } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { parseDecimal } from '@/lib/format';
import { COMPARISON_STYLE } from '@/map/layers/comparison';
import {
  around,
  colourOnMap,
  comparisonLegend,
  comparisonSwitch,
  cornersOnMap,
  DRAFT_STYLE,
  draftOnMap,
  drag,
  editor,
  geometryFigures,
  importedOutlineOnMap,
  moved,
  openGeometryTab,
  savedPointsOnMap,
  saveEdit,
  startButton,
  startEdit,
} from '../support/boundary';
import { blendedColour } from '../support/colours';
import {
  drawnOnMap,
  openMap,
  parcelGeometry,
  rowView,
  settledMapImage,
  tableRow,
} from '../support/map';

const { When, Then } = createBdd();

/** Belongs to "Ion Popescu" in the demo data. */
const OWNED_PARCEL = '019';
const MOVE_PX = 40;
/** The mouse has whole pixels, and the map can round its centre. */
const POINT_TOLERANCE_PX = 1.5;
/** Half of the highlight's width on each side, and the blending at its edge. */
const HIGHLIGHT_TOLERANCE_PX = 10;

/** Around a side of the parcel, and between that side and its points. */
const SIDE_MARGIN_PX = 4;
const POINT_MARGIN_PX = 15;
/** Three rounded figures are compared. */
const AREA_TOLERANCE_HA = 0.011;
/** In the demo data, for parcel 001 of scenario B. */
const IMPORTED_AREA = '30,90 ha';

/** The number of the selected parcel. By CSS: an open edit hides the table from its role. */
async function selectedNumber(page: Page): Promise<string> {
  const number = await page.locator('tr[aria-current="true"]').getByText(/^\d+$/).textContent();
  if (!number) throw new Error('No parcel is selected');
  return number;
}

When('I start editing its boundary', async ({ page }) => {
  await startButton(page).click();
  await expect(editor(page)).toBeVisible();
  await settledMapImage(page);
});

When('I move one vertex outwards', async ({ page }) => {
  const { nw } = await cornersOnMap(page, await selectedNumber(page));
  await drag(page, nw, moved(nw, -MOVE_PX, 0));
});

Then('the map shows the original and the edited boundary in different styles', async ({ page }) => {
  const { nw, sw } = await cornersOnMap(page, await selectedNumber(page));
  // The west side of the imported boundary is now inside the draft, whose fill tints it.
  // Away from the points of the draft, which have a white outline too.
  const westSide = {
    left: Math.min(nw.x, sw.x) - SIDE_MARGIN_PX,
    top: nw.y + POINT_MARGIN_PX,
    right: Math.max(nw.x, sw.x) + SIDE_MARGIN_PX,
    bottom: sw.y - POINT_MARGIN_PX,
  };
  const outline = { ...COMPARISON_STYLE.original, fillOpacity: 1 };
  const imported = blendedColour([outline, DRAFT_STYLE]);
  expect(await colourOnMap(page, imported, westSide)).not.toBeNull();
  expect(await draftOnMap(page, around(moved(nw, -MOVE_PX, 0)))).not.toBeNull();
  await expect(comparisonLegend(page)).toHaveText([
    'Contur importat',
    'Teren adăugat',
    'Teren eliminat',
  ]);
});

Then(
  'I see the original area, the edited area and the difference in hectares',
  async ({ page }) => {
    await openGeometryTab(page);
    await expect(geometryFigures(page)).toHaveText([
      IMPORTED_AREA,
      /^\d+,\d\d ha$/,
      /^\+\d+,\d\d ha$/,
    ]);
    const [original = NaN, edited = NaN, difference = NaN] = (
      await geometryFigures(page).allTextContents()
    ).map((text) => parseDecimal(text.replace('+', '').replace(' ha', '')) ?? NaN);
    expect(Math.abs(edited - original - difference)).toBeLessThan(AREA_TOLERANCE_HA);
  },
);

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
  const number = await selectedNumber(page);
  const { se, nw } = await cornersOnMap(page, number);
  await openMap(page);
  const distances = (await savedPointsOnMap(page, number)).map(({ x, y }) =>
    Math.hypot(x - (nw.x - MOVE_PX), y - nw.y),
  );
  expect(Math.min(...distances)).toBeLessThan(POINT_TOLERANCE_PX);

  // The map draws it too: the highlight is as wide as the edited boundary.
  await tableRow(page, number).getByRole('button').click();
  const { ne } = await cornersOnMap(page, number);
  const editedWidth = Math.max(se.x, ne.x) - (nw.x - MOVE_PX);
  await expect
    .poll(async () => {
      const { highlight } = await drawnOnMap(page);
      return highlight ? Math.abs(highlight.right - highlight.left - editedWidth) : Infinity;
    })
    .toBeLessThan(HIGHLIGHT_TOLERANCE_PX);
});

Then('the original boundary is still available', async ({ page }) => {
  const number = await selectedNumber(page);
  // Not at its corners: the view has the edited boundary in its middle.
  const { left, top, right, bottom } = await rowView(page, number)(parcelGeometry(number));
  const area = {
    left: left - MOVE_PX,
    top: top - MOVE_PX,
    right: right + MOVE_PX,
    bottom: bottom + MOVE_PX,
  };
  expect(await importedOutlineOnMap(page, area)).toBeNull();
  await comparisonSwitch(page).check();
  expect(await importedOutlineOnMap(page, area)).not.toBeNull();
  await openGeometryTab(page);
  await expect(geometryFigures(page).first()).toHaveText(IMPORTED_AREA);
});
