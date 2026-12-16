import { expect, test, type Page } from '@playwright/test';
import type { DemoData, Parcel } from '@/domain/types';
import { parseDecimal } from '@/lib/format';
import type { PolygonStyle } from '@/map';
import { COMPARISON_STYLE } from '@/map/layers/comparison';
import { parcelStyle } from '@/map/layers/cropStyle';
import { SELECTION_HIGHLIGHT } from '@/map/layers/highlight';
import { BLOCK_STYLE } from '@/map/layers/physicalBlocks';
import {
  around,
  cancelButton,
  colourOnMap,
  comparisonLegend,
  comparisonSwitch,
  confirmReset,
  cornersOnMap,
  DRAFT_STYLE,
  drag,
  editor,
  geometryFigures,
  hexColour,
  importedOutlineOnMap,
  leaveQuestion,
  middle,
  moved,
  openGeometryTab,
  openMapWith,
  openScreen,
  resetButton,
  saveEdit,
  startButton,
  startEdit,
  withoutEditPermission,
  type Point,
} from './support/boundary';
import { blendedColour } from './support/colours';
import {
  map,
  openMap,
  parcelGeometry,
  rowView,
  stubTiles,
  tableRow,
  type Area,
} from './support/map';

/** In the demo data, 001 has 30,90 ha with corn. No demo parcel has an edited boundary. */
const PARCEL = '001';
const OTHER_EDITED_PARCEL = '002';
const UNEDITED_PARCEL = '003';
/** Belongs to the farmer of the demo accounts. */
const FARMER_PARCEL = '019';

const IMPORTED_AREA = '30,90 ha';
const NOT_EDITED = 'Parcela nu are un contur modificat.';
const NO_VALUE = '–';
const LEGEND = ['Contur importat', 'Teren adăugat', 'Teren eliminat'];
const AREA_COLUMN = 5;
/** Three rounded figures are compared. */
const AREA_TOLERANCE_HA = 0.011;
/** Around a parcel: the imported boundary can be this far from the middle of the view. */
const VIEW_SHIFT_PX = 30;

const { originalEdge: EDGE, added: ADDED, removed: REMOVED } = COMPARISON_STYLE;
const CORN = parcelStyle('corn');

const selectRow = (page: Page, number: string) =>
  tableRow(page, number).getByRole('button').click();

/** The map shows these fills over the satellite tile at this point, from bottom to top. */
async function expectFills(page: Page, at: Point, styles: PolygonStyle[]) {
  const colour = blendedColour(styles);
  await expect.poll(() => colourOnMap(page, colour, around(at))).not.toBeNull();
}

/** The parcel with its surroundings, after a click on its row. */
async function surroundings(page: Page, number: string): Promise<Area> {
  const { left, top, right, bottom } = await rowView(page, number)(parcelGeometry(number));
  return {
    left: left - VIEW_SHIFT_PX,
    top: top - VIEW_SHIFT_PX,
    right: right + VIEW_SHIFT_PX,
    bottom: bottom + VIEW_SHIFT_PX,
  };
}

async function expectComparison(page: Page, on: boolean) {
  await expect(comparisonLegend(page)).toHaveText(on ? LEGEND : []);
}

/** The shown figures as numbers: the imported area, the edited area and the difference. */
async function figuresInHa(page: Page) {
  await expect(geometryFigures(page)).toHaveCount(3);
  const texts = await geometryFigures(page).allTextContents();
  const numbers = texts.map((text) => {
    const size = parseDecimal(text.replace(/^[+-]/, '').replace(' ha', '')) ?? NaN;
    return text.startsWith('-') ? -size : size;
  });
  const [original = NaN, modified = NaN, difference = NaN] = numbers;
  return { texts, original, modified, difference };
}

/**
 * Moves the north-west corner outwards and the south-east corner inwards, in an open edit of a
 * parcel with its imported boundary. Returns the corners and a point in the changed land.
 */
async function growAndShrink(page: Page) {
  const corners = await cornersOnMap(page, PARCEL);
  const { se, nw } = corners;
  const movedNw = moved(nw, -40, -20);
  const movedSe = moved(se, -30, -25);
  await drag(page, nw, movedNw);
  await drag(page, se, movedSe);
  return { ...corners, movedNw, inAdded: middle(nw, movedNw), inRemoved: middle(se, movedSe) };
}

/**
 * Saves the parcel without a piece at its south-west corner. That corner is on no edge of the
 * bounding box, so the view stays in the next edit. Returns the corners and a point in that piece.
 */
async function saveSmaller(page: Page) {
  await startEdit(page, PARCEL);
  const corners = await cornersOnMap(page, PARCEL);
  const inside = moved(corners.sw, 25, -25);
  await drag(page, corners.sw, inside);
  await saveEdit(page);
  return { ...corners, inRemoved: middle(corners.sw, inside) };
}

/** The parcels, of which these have an edited boundary: the imported one without its last corner. */
const withEditedBoundaries = ({ parcels }: DemoData, numbers: string[]): Parcel[] =>
  parcels.map((parcel) => {
    const { geometryOriginal } = parcel;
    if (!numbers.includes(parcel.number) || geometryOriginal.type !== 'Polygon') return parcel;
    const [first = [], ...others] = geometryOriginal.coordinates[0] ?? [];
    const triangle = [first, ...others.slice(0, 2), first];
    return { ...parcel, geometryModified: { type: 'Polygon', coordinates: [triangle] } };
  });

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
});

test.describe('the comparison on the map', () => {
  test('a saved edit shows both outlines, the added and the removed land', async ({ page }) => {
    await openMap(page);
    await startEdit(page, PARCEL);
    const { nw, movedNw, inAdded, inRemoved } = await growAndShrink(page);
    await saveEdit(page);
    await comparisonSwitch(page).check();

    await expectComparison(page, true);
    await expectFills(page, inAdded, [CORN, ADDED]);
    await expectFills(page, inRemoved, [BLOCK_STYLE, REMOVED]);
    const edited = hexColour(SELECTION_HIGHLIGHT.stroke);
    expect(await importedOutlineOnMap(page, around(nw))).not.toBeNull();
    expect(await colourOnMap(page, hexColour(EDGE.stroke), around(nw))).not.toBeNull();
    expect(await colourOnMap(page, edited, around(nw))).toBeNull();
    expect(await colourOnMap(page, edited, around(movedNw))).not.toBeNull();
    expect(await importedOutlineOnMap(page, around(movedNw))).toBeNull();

    await comparisonSwitch(page).uncheck();
    await expectComparison(page, false);
    await expectFills(page, inAdded, [CORN]);
    await expectFills(page, inRemoved, [BLOCK_STYLE]);
    expect(await importedOutlineOnMap(page, around(nw))).toBeNull();
  });

  test('it is on during an edit without the switch, then as the switch says', async ({ page }) => {
    await openMap(page);
    await selectRow(page, PARCEL);
    await expect(comparisonSwitch(page)).not.toBeChecked();
    await expect(comparisonSwitch(page)).toBeDisabled();
    await expectComparison(page, false);

    await startEdit(page, PARCEL);
    await expect(comparisonSwitch(page)).toHaveCount(0);
    await expectComparison(page, true);
    const { inAdded, inRemoved } = await growAndShrink(page);
    await expectFills(page, inAdded, [ADDED, DRAFT_STYLE]);
    await expectFills(page, inRemoved, [BLOCK_STYLE, CORN, REMOVED]);

    await saveEdit(page);
    await expect(comparisonSwitch(page)).not.toBeChecked();
    await expect(comparisonSwitch(page)).toBeEnabled();
    await expectComparison(page, false);
    await comparisonSwitch(page).check();
    await expectComparison(page, true);

    // After another edit, the switch is where it was.
    await startButton(page).click();
    await expect(comparisonSwitch(page)).toHaveCount(0);
    await expectComparison(page, true);
    await cancelButton(page).click();
    await expect(comparisonSwitch(page)).toBeChecked();
    await expectComparison(page, true);
    await comparisonSwitch(page).uncheck();
    await expectComparison(page, false);
  });

  test('the switch keeps its position for other parcels, and is disabled without an edited boundary', async ({
    page,
  }) => {
    await openMapWith(page, 'user-admin', (data) => ({
      parcels: withEditedBoundaries(data, [PARCEL, OTHER_EDITED_PARCEL]),
    }));
    await selectRow(page, PARCEL);
    await comparisonSwitch(page).check();

    await selectRow(page, OTHER_EDITED_PARCEL);
    await expect(comparisonSwitch(page)).toBeChecked();
    await expectComparison(page, true);
    const area = await surroundings(page, OTHER_EDITED_PARCEL);
    expect(await importedOutlineOnMap(page, area)).not.toBeNull();

    await selectRow(page, UNEDITED_PARCEL);
    await expect(comparisonSwitch(page)).toBeDisabled();
    await expect(comparisonSwitch(page)).toBeChecked();
    await expectComparison(page, false);

    await selectRow(page, PARCEL);
    await expect(comparisonSwitch(page)).toBeEnabled();
    await expectComparison(page, true);
  });

  test('a reset disables the switch and ends the comparison', async ({ page }) => {
    await openMapWith(page, 'user-admin', (data) => ({
      parcels: withEditedBoundaries(data, [PARCEL]),
    }));
    await selectRow(page, PARCEL);
    await comparisonSwitch(page).check();
    await confirmReset(page);
    await expect(comparisonSwitch(page)).toBeDisabled();
    await expectComparison(page, false);
    expect(await importedOutlineOnMap(page, await surroundings(page, PARCEL))).toBeNull();
  });

  test('a farmer without the edit permission can compare, but not edit or reset', async ({
    page,
  }) => {
    await openMapWith(page, 'user-farmer', (data) => ({
      users: withoutEditPermission(data),
      parcels: withEditedBoundaries(data, [FARMER_PARCEL]),
    }));
    await selectRow(page, FARMER_PARCEL);
    await expectComparison(page, false);
    await comparisonSwitch(page).check();
    await expectComparison(page, true);
    const area = await surroundings(page, FARMER_PARCEL);
    expect(await importedOutlineOnMap(page, area)).not.toBeNull();
    await openGeometryTab(page);
    expect((await figuresInHa(page)).difference).toBeLessThan(0);
    await expect(startButton(page)).toHaveCount(0);
    await expect(resetButton(page)).toHaveCount(0);

    await comparisonSwitch(page).uncheck();
    await expectComparison(page, false);
  });
});

test.describe('the figures in "Modificări contur"', () => {
  test.beforeEach(async ({ page }) => {
    await openMap(page);
  });

  for (const [name, from, right, down, sign] of [
    ['grew', 'nw', -40, -20, '+'],
    ['shrank', 'nw', 20, 20, '-'],
  ] as const) {
    test(`a parcel that ${name} has a difference with "${sign}"`, async ({ page }) => {
      await startEdit(page, PARCEL);
      const corner = (await cornersOnMap(page, PARCEL))[from];
      await drag(page, corner, moved(corner, right, down));
      await saveEdit(page);
      await openGeometryTab(page);

      const { texts, original, modified, difference } = await figuresInHa(page);
      expect(texts[0]).toBe(IMPORTED_AREA);
      expect(texts[2]?.startsWith(sign)).toBe(true);
      expect(Math.abs(modified - original - difference)).toBeLessThan(AREA_TOLERANCE_HA);
      const inTable = tableRow(page, PARCEL).getByRole('cell').nth(AREA_COLUMN);
      await expect(inTable).toHaveText((texts[1] ?? '').replace(' ha', ''));
      await expect(page.getByText(NOT_EDITED)).toHaveCount(0);

      await openScreen(page, 'Detalii parcelă');
      await expect(map(page)).toHaveCount(0);
      await openGeometryTab(page);
      await expect(geometryFigures(page)).toHaveText(texts);
    });
  }

  test('a moved parcel has a difference of 0,00 without a sign', async ({ page }) => {
    await startEdit(page, PARCEL);
    const { se, nw } = await cornersOnMap(page, PARCEL);
    const inside = middle(nw, se);
    // 15 pixels are about 100 m.
    await drag(page, inside, moved(inside, 12, 9));
    await saveEdit(page);
    await openGeometryTab(page);
    await expect(geometryFigures(page)).toHaveText([IMPORTED_AREA, IMPORTED_AREA, '0,00 ha']);
  });

  test('a parcel without an edited boundary has only the imported area and says so', async ({
    page,
  }) => {
    await selectRow(page, PARCEL);
    const tab = await openGeometryTab(page);
    const expectNoEdit = async () => {
      await expect(geometryFigures(page)).toHaveText([IMPORTED_AREA]);
      await expect(tab.getByText(NOT_EDITED)).toBeVisible();
    };
    await expectNoEdit();

    await startEdit(page, PARCEL);
    await expect(geometryFigures(page)).toHaveText([IMPORTED_AREA, IMPORTED_AREA, '0,00 ha']);
    await expect(tab.getByText(NOT_EDITED)).toHaveCount(0);
    await growAndShrink(page);
    await saveEdit(page);
    await expect(geometryFigures(page)).toHaveCount(3);
    await confirmReset(page);
    await expectNoEdit();
  });
});

test.describe('the comparison of a draft', () => {
  test.beforeEach(async ({ page }) => {
    await openMap(page);
  });

  test('it follows each change, and the saved boundary after a cancel', async ({ page }) => {
    const { nw, inRemoved } = await saveSmaller(page);
    await comparisonSwitch(page).check();
    await openGeometryTab(page);
    const saved = await figuresInHa(page);

    await startButton(page).click();
    await expect(editor(page)).toBeVisible();
    await expect(geometryFigures(page)).toHaveText(saved.texts);
    const movedNw = moved(nw, -40, -20);
    await drag(page, nw, movedNw);
    await expect(geometryFigures(page)).not.toHaveText(saved.texts);
    expect((await figuresInHa(page)).modified).toBeGreaterThan(saved.modified);
    await expectFills(page, middle(nw, movedNw), [ADDED, DRAFT_STYLE]);
    await expectFills(page, inRemoved, [BLOCK_STYLE, REMOVED]);

    await cancelButton(page).click();
    await expect(geometryFigures(page)).toHaveText(saved.texts);
    await expectFills(page, middle(nw, movedNw), []);
    await expectFills(page, inRemoved, [BLOCK_STYLE, REMOVED]);
  });

  test('an impossible shape has no land and no figures until it is repaired', async ({ page }) => {
    await startEdit(page, PARCEL);
    await openGeometryTab(page);
    const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
    const across = moved(middle(se, ne), 60, 0);
    await drag(page, nw, across);
    await expect(geometryFigures(page)).toHaveText([IMPORTED_AREA, NO_VALUE, NO_VALUE]);
    await expectComparison(page, true);
    expect(await importedOutlineOnMap(page, around(nw))).not.toBeNull();
    // Inside the imported boundary and outside the draft, so it would be removed land.
    const inRemoved = moved(middle(nw, sw), 15, -20);
    await expectFills(page, inRemoved, [BLOCK_STYLE, CORN]);

    await drag(page, across, moved(nw, 30, 30));
    const { modified, difference } = await figuresInHa(page);
    expect(modified).toBeGreaterThan(0);
    expect(difference).toBeLessThan(0);
    await expectFills(page, moved(nw, 12, 12), [BLOCK_STYLE, CORN, REMOVED]);
  });

  test('leaving the map loses the draft, and turns the switch off', async ({ page }) => {
    const { nw } = await saveSmaller(page);
    await comparisonSwitch(page).check();
    await openGeometryTab(page);
    const { texts: saved } = await figuresInHa(page);

    await startButton(page).click();
    await expect(editor(page)).toBeVisible();
    await drag(page, nw, moved(nw, -40, -20));
    await expect(geometryFigures(page)).not.toHaveText(saved);
    await openScreen(page, 'Detalii parcelă');
    await leaveQuestion(page).getByRole('button', { name: 'Părăsește harta' }).click();
    await expect(map(page)).toHaveCount(0);
    await openGeometryTab(page);
    await expect(geometryFigures(page)).toHaveText(saved);

    await openScreen(page, 'Hartă');
    await expect(comparisonSwitch(page)).toBeEnabled();
    await expect(comparisonSwitch(page)).not.toBeChecked();
    await expectComparison(page, false);
  });
});
