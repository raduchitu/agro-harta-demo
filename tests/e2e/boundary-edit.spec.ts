import { expect, test, type Page } from '@playwright/test';
import type { Polygon, Position } from 'geojson';
import { generateSeed } from '@/data/generateSeed';
import { CROP_TYPES, type AreaGeometry, type DemoData } from '@/domain/types';
import { today } from '@/lib/dates';
import { areaHa } from '@/gis/area';
import { wgs84ToStereo70 } from '@/gis/projection';
import { parseDecimal } from '@/lib/format';
import { PARCEL_OUTLINE } from '@/map/layers/cropStyle';
import { SELECTION_HIGHLIGHT } from '@/map/layers/highlight';
import { STORAGE_KEY, STORE_VERSION } from '@/store/createAppStore';
import {
  cancelButton,
  colourOnMap,
  cornersOnMap,
  drag,
  draftOnMap,
  editor,
  middle,
  moved,
  resetButton,
  saveButton,
  savedPointsOnMap,
  saveEdit,
  startButton,
  startEdit,
  storedParcel,
  type Point,
} from './support/boundary';
import {
  blocks,
  box,
  client,
  clickMiddle,
  drawnOnMap,
  fitTo,
  map,
  openMap,
  parcelGeometry,
  parcels,
  parcelSummary,
  rowView,
  settledMapImage,
  stubTiles,
  switchAccount,
  tableRow,
  type Area,
} from './support/map';

/** In the demo data, 001 has 30,90 ha with a crop and a policy, 002 has 32,71 ha and no policy. */
const PARCEL = '001';
const CROP_ONLY_PARCEL = '002';
const OTHER_PARCEL = '003';
/** Belongs to the farmer of the demo accounts. */
const FARMER_PARCEL = '019';
/** The RO identifier of parcels 001 to 005. */
const ILFOV_RO = 'RO900000007';

const AREA_COLUMN = 5;
const STATUS_COLUMN = 7;
const AREA_IN_SUMMARY = 3;
/** The map draws a point about 7 pixels around its position. */
const DRAFT_TOLERANCE_PX = 9;
/** The mouse has whole pixels, and the map can round its centre. */
const POINT_TOLERANCE_PX = 1.5;
/** Half of the highlight's width, and the blending at its edge. */
const HIGHLIGHT_TOLERANCE_PX = 5;
/** Three rounded figures are compared. */
const AREA_TOLERANCE_HA = 0.011;
const IMPORTED_AREA = '30,90';

const CROSSING =
  'Conturul se intersectează cu el însuși. Mută sau șterge un punct ca să poți salva.';
const NOT_EDITABLE = /nu poate fi modificat, pentru că are mai multe părți sau un gol/;

const coverage = (page: Page) => page.getByRole('checkbox', { name: 'Asigurări' });
const warning = (page: Page) => page.getByRole('status').filter({ hasText: 'mai mică decât' });
const leaveQuestion = (page: Page) =>
  page.getByRole('dialog', { name: 'Părăsești harta?', exact: true });
const resetQuestion = (page: Page) =>
  page.getByRole('dialog', { name: 'Resetezi conturul?', exact: true });
const accountMenu = (page: Page) => page.getByRole('button', { name: /^Cont:/ });
const selectRow = (page: Page, number: string) =>
  tableRow(page, number).getByRole('button').click();
const cell = (page: Page, number: string, column: number) =>
  tableRow(page, number).getByRole('cell').nth(column);

async function openScreen(page: Page, name: string) {
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  await nav.getByRole('link', { name, exact: true }).click();
}

async function openMapScreen(page: Page) {
  await openScreen(page, 'Hartă');
  await expect(map(page)).toHaveAttribute('data-ready', 'true');
}

/** Opens the map with changed demo data. A later reload keeps what the test saved. */
async function openMapWith(
  page: Page,
  currentUserId: string,
  change: (data: DemoData) => Partial<DemoData>,
) {
  const seed = generateSeed({ referenceDate: today() });
  const data: DemoData = { ...seed, ...change(seed) };
  await page.addInitScript(
    ([key, value]) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    },
    [
      STORAGE_KEY,
      JSON.stringify({ state: { data, currentUserId }, version: STORE_VERSION }),
    ] as const,
  );
  await openMap(page);
}

/** The parcels with another imported boundary for one of them, made from its closed ring. */
const withBoundary = (
  { parcels: all }: DemoData,
  number: string,
  change: (ring: Position[]) => AreaGeometry,
) =>
  all.map((parcel) =>
    parcel.number === number
      ? {
          ...parcel,
          geometryOriginal: change((parcel.geometryOriginal as Polygon).coordinates[0] ?? []),
        }
      : parcel,
  );

const withoutEditPermission = ({ users }: DemoData) =>
  users.map((user) => ({
    ...user,
    permissions: user.permissions.filter((permission) => permission !== 'parcels.editBoundary'),
  }));

const storedText = (page: Page) => page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);

const areaOf = (points: Point[]): Area => ({
  left: Math.min(...points.map(({ x }) => x)),
  top: Math.min(...points.map(({ y }) => y)),
  right: Math.max(...points.map(({ x }) => x)),
  bottom: Math.max(...points.map(({ y }) => y)),
});

/** The draft reaches these points and no further. */
async function expectDraftAround(page: Page, points: Point[]) {
  const expected = areaOf(points);
  await expect
    .poll(async () => {
      const draft = await draftOnMap(page);
      return draft ? differingEdges(draft, expected, DRAFT_TOLERANCE_PX) : 'no draft';
    })
    .toEqual([]);
}

function differingEdges(a: Area, b: Area, tolerance: number) {
  const edges = ['left', 'top', 'right', 'bottom'] as const;
  return edges.filter((edge) => Math.abs(a[edge] - b[edge]) > tolerance);
}

/** The cyan outline surrounds this area, or is missing. */
async function expectHighlight(page: Page, area: Area | null) {
  await expect
    .poll(async () => {
      const { highlight } = await drawnOnMap(page);
      if (!highlight || !area) return highlight === area ? [] : 'highlight or not';
      return differingEdges(highlight, area, HIGHLIGHT_TOLERANCE_PX);
    })
    .toEqual([]);
}

/** The saved boundary of the parcel has exactly these points, from any start. */
async function expectSavedPoints(page: Page, number: string, expected: Point[]) {
  const saved = await savedPointsOnMap(page, number);
  expect(saved).toHaveLength(expected.length);
  for (const { x, y } of expected) {
    const distances = saved.map((point) => Math.hypot(point.x - x, point.y - y));
    expect(Math.min(...distances)).toBeLessThan(POINT_TOLERANCE_PX);
  }
}

const hexColour = (hex: string) =>
  [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
const around = ({ x, y }: Point): Area => ({
  left: Math.round(x) - 8,
  top: Math.round(y) - 8,
  right: Math.round(x) + 8,
  bottom: Math.round(y) + 8,
});

/** The uninsured hectares on the dashboard. */
async function uninsuredHa(page: Page) {
  await openScreen(page, 'Panou general');
  const figures = page.getByRole('main').getByRole('definition');
  await expect(figures).toHaveCount(2);
  return parseDecimal(((await figures.last().textContent()) ?? '').replace('ha', '')) ?? NaN;
}

/** The insured and the uninsured hectares on the dashboard, as shown. */
async function dashboardFigures(page: Page) {
  await openScreen(page, 'Panou general');
  const figures = page.getByRole('main').getByRole('definition');
  await expect(figures).toHaveCount(2);
  return figures.allTextContents();
}

/**
 * Saves the parcel without a piece at its south-west corner. That corner is on no edge of the
 * bounding box, so the view stays. Returns the corners, and where that one is now.
 */
async function saveSmallerParcel(page: Page) {
  await startEdit(page, PARCEL);
  const corners = await cornersOnMap(page, PARCEL);
  const inside = moved(corners.sw, 25, -25);
  await drag(page, corners.sw, inside);
  await saveEdit(page);
  return { ...corners, inside };
}

async function confirmReset(page: Page) {
  await resetButton(page).click();
  await resetQuestion(page).getByRole('button', { name: 'Resetează', exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
});

test.describe('editing points', () => {
  test.beforeEach(async ({ page }) => {
    await openMap(page);
  });

  test('a user moves, adds and removes a point, and the draft follows', async ({ page }) => {
    await startEdit(page, PARCEL);
    await expect(editor(page).getByRole('listitem')).toHaveText([
      /^Mută un punct/,
      /^Adaugă un punct/,
      /^Șterge un punct/,
      /^Mută toată parcela/,
    ]);
    const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
    await expectDraftAround(page, [sw, se, ne, nw]);

    const movedNw = moved(nw, -40, -20);
    await drag(page, nw, movedNw);
    await expectDraftAround(page, [sw, se, ne, movedNw]);

    const added = middle(sw, se);
    await page.mouse.click(added.x, added.y);
    const movedAdded = moved(added, 0, 50);
    await drag(page, added, movedAdded);
    await expectDraftAround(page, [sw, se, ne, movedNw, movedAdded]);

    await page.mouse.click(movedNw.x, movedNw.y, { button: 'right' });
    await expectDraftAround(page, [sw, se, ne, movedAdded]);

    await saveEdit(page);
    await expectSavedPoints(page, PARCEL, [sw, movedAdded, se, ne]);
  });

  test('a drag of a small middle point adds it there', async ({ page }) => {
    await startEdit(page, PARCEL);
    const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
    const added = moved(middle(nw, sw), -40, 0);
    await drag(page, middle(nw, sw), added);
    await saveEdit(page);
    await expectSavedPoints(page, PARCEL, [sw, se, ne, nw, added]);
  });

  test('a slow drag moves the point and not the map', async ({ page }) => {
    await startEdit(page, PARCEL);
    const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
    const movedNw = moved(nw, -40, 0);
    await page.mouse.move(nw.x, nw.y);
    await page.mouse.down();
    await page.mouse.move(movedNw.x, movedNw.y, { steps: 40 });
    await page.mouse.up();
    await saveEdit(page);
    await expectSavedPoints(page, PARCEL, [sw, se, ne, movedNw]);
  });

  test('a right-click with a slightly moving hand removes the point', async ({ page }) => {
    await startEdit(page, PARCEL);
    const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
    await page.mouse.move(nw.x, nw.y);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(nw.x + 2, nw.y);
    await page.mouse.up({ button: 'right' });
    await saveEdit(page);
    await expectSavedPoints(page, PARCEL, [sw, se, ne]);
  });

  test('three points stay', async ({ page }) => {
    await startEdit(page, PARCEL);
    const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
    await page.mouse.click(nw.x, nw.y, { button: 'right' });
    await expect(saveButton(page)).toBeEnabled();
    const triangle = await settledMapImage(page);

    await page.mouse.click(se.x, se.y, { button: 'right' });
    // Away from the point, so that only the draft could change the image.
    await page.mouse.move(nw.x - 100, nw.y);
    expect(await settledMapImage(page)).toBe(triangle);
    await saveEdit(page);
    await expectSavedPoints(page, PARCEL, [sw, se, ne]);
  });

  test('Delete and Escape leave the draft and its points', async ({ page }) => {
    await startEdit(page, PARCEL);
    const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
    const movedNw = moved(nw, -40, -20);
    await drag(page, nw, movedNw);
    await expect(map(page).locator('canvas')).toBeFocused();
    const before = await settledMapImage(page);
    await page.keyboard.press('Delete');
    expect(await settledMapImage(page)).toBe(before);
    await page.keyboard.press('Escape');
    expect(await settledMapImage(page)).toBe(before);
    await saveEdit(page);
    await expectSavedPoints(page, PARCEL, [sw, se, ne, movedNw]);
  });

  test('Ctrl+R and Ctrl+S reach the browser', async ({ page }) => {
    await startEdit(page, PARCEL);
    const { nw } = await cornersOnMap(page, PARCEL);
    await drag(page, nw, moved(nw, -20, 0));
    await expect(map(page).locator('canvas')).toBeFocused();
    const prevented = await page.evaluateHandle(() => {
      const found: [string, boolean][] = [];
      // The last listener of each key press: it sees what the editor did, then stops the browser.
      window.addEventListener('keydown', (event) => {
        found.push([event.key, event.defaultPrevented]);
        event.preventDefault();
      });
      return found;
    });
    await page.keyboard.press('Control+r');
    await page.keyboard.press('Control+s');
    expect(await prevented.jsonValue()).toEqual([
      ['Control', false],
      ['r', false],
      ['Control', false],
      ['s', false],
    ]);
  });

  test('a drag that ends outside the map leaves the point there', async ({ page }) => {
    await startEdit(page, PARCEL);
    const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
    const { x: mapLeft } = await box(map(page));
    const outside = { x: mapLeft - 100, y: nw.y };
    await drag(page, nw, outside);
    await expect(saveButton(page)).toBeEnabled();

    // Without a button, over the map again: the point must not follow.
    await page.mouse.move(nw.x, nw.y - 40, { steps: 5 });
    await page.mouse.move(nw.x + 100, nw.y - 40, { steps: 5 });
    await saveEdit(page);
    await expectSavedPoints(page, PARCEL, [sw, se, ne, outside]);
  });

  test('a drag of the map right after a removal changes no point', async ({ page }) => {
    await startEdit(page, PARCEL);
    const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
    await page.mouse.click(nw.x, nw.y, { button: 'right' });
    await expect(saveButton(page)).toBeEnabled();
    const before = await draftOnMap(page);
    // No mouse move before the button goes down.
    await page.mouse.down();
    await page.mouse.move(nw.x - 60, nw.y + 30, { steps: 8 });
    await page.mouse.up();

    const after = await draftOnMap(page);
    // The map moved with its content.
    expect(Math.abs((after?.left ?? 0) - (before?.left ?? 0) + 60)).toBeLessThan(15);
    await saveEdit(page);
    await expectSavedPoints(page, PARCEL, [sw, se, ne]);
  });

  test('saving needs a change', async ({ page }) => {
    await startEdit(page, PARCEL);
    await expect(saveButton(page)).toBeDisabled();
    const { se, nw } = await cornersOnMap(page, PARCEL);
    // About 30 pixels from the nearest point, so this click adds none.
    const inside = middle(nw, se);
    await page.mouse.click(inside.x, inside.y);
    await expect(saveButton(page)).toBeDisabled();
    await drag(page, nw, moved(nw, -20, 0));
    await expect(saveButton(page)).toBeEnabled();
  });

  test('a crossing boundary cannot be saved until it is repaired', async ({ page }) => {
    await startEdit(page, PARCEL);
    const { se, ne, nw } = await cornersOnMap(page, PARCEL);
    const across = moved(middle(se, ne), 60, 0);
    await drag(page, nw, across);
    await expect(editor(page).getByRole('alert')).toHaveText(CROSSING);
    await expect(saveButton(page)).toBeDisabled();

    await drag(page, across, moved(nw, 15, 15));
    await expect(editor(page).getByRole('alert')).toHaveCount(0);
    await expect(saveButton(page)).toBeEnabled();
  });
});

test.describe('moving the whole parcel', () => {
  test.beforeEach(async ({ page }) => {
    await openMap(page);
  });

  test('a drag from the inside moves every point equally and keeps the area', async ({ page }) => {
    await startEdit(page, PARCEL);
    const { se, nw } = await cornersOnMap(page, PARCEL);
    const inside = middle(nw, se);
    // 15 pixels are about 100 m.
    await drag(page, inside, moved(inside, 12, 9));
    await saveEdit(page);

    const { geometryOriginal, geometryModified } = await storedParcel(page, PARCEL);
    const before = (geometryOriginal as Polygon).coordinates[0]?.map(wgs84ToStereo70) ?? [];
    const after = (geometryModified as Polygon).coordinates[0]?.map(wgs84ToStereo70) ?? [];
    expect(after).toHaveLength(before.length);
    const shifts = after.map(([x = 0, y = 0], index) => ({
      east: x - (before[index]?.[0] ?? 0),
      north: y - (before[index]?.[1] ?? 0),
    }));
    const [first = { east: 0, north: 0 }] = shifts;
    expect(first.east).toBeGreaterThan(0);
    expect(first.north).toBeLessThan(0);
    expect(Math.abs(Math.hypot(first.east, first.north) - 100)).toBeLessThan(25);
    for (const { east, north } of shifts) {
      expect(Math.hypot(east - first.east, north - first.north)).toBeLessThan(0.05);
    }
    const grown = areaHa(geometryModified as Polygon) - areaHa(geometryOriginal);
    expect(Math.abs(grown)).toBeLessThan(0.01);
  });

  test('a slow drag moves the parcel and not the map', async ({ page }) => {
    await selectRow(page, PARCEL);
    const { se, nw } = await cornersOnMap(page, PARCEL);
    const inside = middle(nw, se);
    const pointer = moved(inside, 40, 0);
    await page.mouse.move(pointer.x, pointer.y);
    const mapBefore = await settledMapImage(page);
    await startEdit(page, PARCEL);
    const before = await draftOnMap(page);

    await page.mouse.move(inside.x, inside.y);
    await page.mouse.down();
    await page.mouse.move(pointer.x, pointer.y, { steps: 40 });
    await page.mouse.up();
    const after = await draftOnMap(page);
    const followed = (after?.left ?? 0) - (before?.left ?? 0);
    expect(followed).toBeGreaterThan(30);
    expect(followed).toBeLessThanOrEqual(40);

    await cancelButton(page).click();
    await page.mouse.move(pointer.x, pointer.y);
    expect(await settledMapImage(page)).toBe(mapBefore);
  });

  test('a click inside changes nothing, and a drag beside the parcel moves the map', async ({
    page,
  }) => {
    await startEdit(page, PARCEL);
    const { sw, se, nw } = await cornersOnMap(page, PARCEL);
    const before = await draftOnMap(page);
    const inside = middle(nw, se);
    await page.mouse.click(inside.x, inside.y);
    expect(await draftOnMap(page)).toEqual(before);

    const beside = moved(middle(nw, sw), -40, 0);
    await drag(page, beside, moved(beside, -60, 30));
    const after = await draftOnMap(page);
    // The map moved with its content.
    expect(Math.abs((after?.left ?? 0) - (before?.left ?? 0) + 60)).toBeLessThan(15);
    // Only a changed draft can be saved.
    await expect(saveButton(page)).toBeDisabled();
  });

  // A fast mouse skips pixels: its first move can end on something else than the press.
  async function fastDrag(page: Page, from: Point, firstMove: Point, to: Point) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(firstMove.x, firstMove.y);
    await page.mouse.move(to.x, to.y, { steps: 4 });
    await page.mouse.up();
  }

  test('a fast drag from beside the parcel into it moves the map', async ({ page }) => {
    await startEdit(page, PARCEL);
    const { sw, nw } = await cornersOnMap(page, PARCEL);
    const before = await draftOnMap(page);
    // Between the corner and the middle point, and more than 10 pixels from both.
    const beside = moved(middle(nw, middle(nw, sw)), -8, 0);
    await fastDrag(page, beside, moved(beside, 20, 0), moved(beside, 60, 0));
    const after = await draftOnMap(page);
    expect(Math.abs((after?.left ?? 0) - (before?.left ?? 0) - 60)).toBeLessThan(15);
    await expect(saveButton(page)).toBeDisabled();
  });

  for (const [name, handleOf, inwards] of [
    ['a corner', ({ nw }: { nw: Point; sw: Point }) => nw, { x: 13, y: 13 }],
    ['a middle point', ({ nw, sw }: { nw: Point; sw: Point }) => middle(nw, sw), { x: 18, y: 0 }],
  ] as const) {
    test(`a fast drag from the inside over ${name} moves the parcel`, async ({ page }) => {
      await startEdit(page, PARCEL);
      const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
      const handle = handleOf({ nw, sw });
      const { x, y } = inwards;
      await fastDrag(page, moved(handle, x, y), handle, moved(handle, -x, -y));
      await saveEdit(page);
      const expected = [sw, se, ne, nw].map((corner) => moved(corner, -2 * x, -2 * y));
      await expectSavedPoints(page, PARCEL, expected);
    });
  }

  test('a press beside the parcel moves the map, also without a mouse move before it', async ({
    page,
  }) => {
    await startEdit(page, PARCEL);
    const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
    const pointer = moved(middle(nw, se), 16, 12);
    await drag(page, middle(nw, se), pointer);
    // Moves the map 100 pixels, so that the still pointer is beside the parcel.
    await page.keyboard.press('ArrowRight');
    const before = await draftOnMap(page);
    expect(before?.right).toBeLessThan(pointer.x - DRAFT_TOLERANCE_PX);

    await page.mouse.down();
    await page.mouse.move(pointer.x + 60, pointer.y, { steps: 8 });
    await page.mouse.up();
    const after = await draftOnMap(page);
    expect(Math.abs((after?.left ?? 0) - (before?.left ?? 0) - 60)).toBeLessThan(15);
    await saveEdit(page);
    const expected = [sw, se, ne, nw].map((corner) => moved(corner, 16, 12));
    await expectSavedPoints(page, PARCEL, expected);
  });
});

test.describe('resetting the boundary', () => {
  test.beforeEach(async ({ page }) => {
    await openMap(page);
  });

  test('a confirmed reset brings the imported boundary back, also after a reload', async ({
    page,
  }) => {
    await selectRow(page, PARCEL);
    const { geometryOriginal } = await storedParcel(page, PARCEL);
    await saveSmallerParcel(page);
    expect((await storedParcel(page, PARCEL)).geometryModified).not.toBeNull();
    await expect(cell(page, PARCEL, AREA_COLUMN)).not.toHaveText(IMPORTED_AREA);

    await confirmReset(page);
    await expect(cell(page, PARCEL, AREA_COLUMN)).toHaveText(IMPORTED_AREA);
    await expect(resetButton(page)).toBeDisabled();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await openMap(page);
    await expect(cell(page, PARCEL, AREA_COLUMN)).toHaveText(IMPORTED_AREA);
    const reset = await storedParcel(page, PARCEL);
    expect(reset.geometryModified).toBeNull();
    expect(JSON.stringify(reset.geometryOriginal)).toBe(JSON.stringify(geometryOriginal));
    await selectRow(page, PARCEL);
    await expectHighlight(page, await rowView(page, PARCEL)(parcelGeometry(PARCEL)));
  });

  test('a cancelled reset keeps the saved boundary and an open draft', async ({ page }) => {
    const { se, ne, nw, inside } = await saveSmallerParcel(page);
    const before = await storedText(page);
    const cancelReset = async (text: string) => {
      await resetButton(page).click();
      await expect(resetQuestion(page)).toContainText(text);
      await resetQuestion(page).getByRole('button', { name: 'Renunță', exact: true }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      expect(await storedText(page)).toBe(before);
    };
    await cancelReset('Conturul modificat se pierde și revine conturul importat.');

    await startButton(page).click();
    await expect(editor(page)).toBeVisible();
    const movedNw = moved(nw, -40, -20);
    await drag(page, nw, movedNw);
    await cancelReset(
      'Conturul modificat și modificările nesalvate se pierd și revine conturul importat.',
    );
    await expectDraftAround(page, [inside, se, ne, movedNw]);
    await saveEdit(page);
    await expectSavedPoints(page, PARCEL, [inside, se, ne, movedNw]);
  });

  test('a parcel without a saved change has nothing to reset', async ({ page }) => {
    await selectRow(page, PARCEL);
    await expect(resetButton(page)).toBeDisabled();
    await startEdit(page, PARCEL);
    const { nw } = await cornersOnMap(page, PARCEL);
    await drag(page, nw, moved(nw, -20, 0));
    await expect(saveButton(page)).toBeEnabled();
    await expect(resetButton(page)).toBeDisabled();
  });

  test('every view follows a reset, and the warning ends', async ({ page }) => {
    const highlightAt = (point: Point) =>
      colourOnMap(page, hexColour(SELECTION_HIGHLIGHT.stroke), around(point));
    const figures = await dashboardFigures(page);
    await openMapScreen(page);
    const { sw, inside } = await saveSmallerParcel(page);
    await expect(warning(page)).toBeVisible();
    await expect(parcelSummary(page).nth(AREA_IN_SUMMARY)).not.toHaveText(`${IMPORTED_AREA} ha`);
    expect(await dashboardFigures(page)).not.toEqual(figures);

    await openMapScreen(page);
    await selectRow(page, PARCEL);
    expect(await highlightAt(inside)).not.toBeNull();
    expect(await highlightAt(sw)).toBeNull();
    await confirmReset(page);
    await expect(warning(page)).toHaveCount(0);
    await expect(cell(page, PARCEL, AREA_COLUMN)).toHaveText(IMPORTED_AREA);
    await expect(parcelSummary(page).nth(AREA_IN_SUMMARY)).toHaveText(`${IMPORTED_AREA} ha`);
    expect(await highlightAt(inside)).toBeNull();
    expect(await highlightAt(sw)).not.toBeNull();
    expect(await dashboardFigures(page)).toEqual(figures);
  });

  test('a reset during an edit discards the draft and ends the edit', async ({ page }) => {
    const { nw } = await saveSmallerParcel(page);
    await startButton(page).click();
    await expect(editor(page)).toBeVisible();
    await drag(page, nw, moved(nw, -40, -20));
    await resetButton(page).click();
    await expect(resetQuestion(page)).toContainText('modificările nesalvate se pierd');
    await resetQuestion(page).getByRole('button', { name: 'Resetează', exact: true }).click();

    await expect(editor(page)).toHaveCount(0);
    expect(await draftOnMap(page)).toBeNull();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect((await storedParcel(page, PARCEL)).geometryModified).toBeNull();
    await expect(cell(page, PARCEL, AREA_COLUMN)).toHaveText(IMPORTED_AREA);
    await expectHighlight(page, await rowView(page, PARCEL)(parcelGeometry(PARCEL)));

    await selectRow(page, OTHER_PARCEL);
    await expect(parcelSummary(page).first()).toHaveText(OTHER_PARCEL);
    await switchAccount(page, 'user-farmer');
    await expect(accountMenu(page)).toContainText('Fermier');
  });
});

test.describe('starting and ending an edit', () => {
  test.beforeEach(async ({ page }) => {
    await openMap(page);
  });

  test('an edit shows the parcel in the view of a row click', async ({ page }) => {
    await selectRow(page, PARCEL);
    const { x, y, width, height } = await box(map(page));
    const centre = { x: x + width / 2, y: y + height / 2 };
    for (let count = 0; count < 2; count += 1) await drag(page, centre, moved(centre, 300, 200));
    await expectHighlight(page, null);

    await startButton(page).click();
    const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
    await expectDraftAround(page, [sw, se, ne, nw]);
    const movedNw = moved(nw, -30, 0);
    await drag(page, nw, movedNw);
    await expectDraftAround(page, [sw, se, ne, movedNw]);
  });

  test('an edit turns the parcel layer on, and it stays on', async ({ page }) => {
    await coverage(page).check();
    await parcels(page).uncheck();
    const shownAt = await fitTo(page, ILFOV_RO);
    await clickMiddle(page, await shownAt(parcelGeometry(PARCEL)));
    await expect(parcelSummary(page).first()).toHaveText(PARCEL);
    await coverage(page).uncheck();
    expect((await drawnOnMap(page)).parcels).toBeNull();

    await startButton(page).click();
    await expect(editor(page)).toBeVisible();
    await expect(parcels(page)).toBeChecked();
    const { nw } = await cornersOnMap(page, PARCEL);
    await drag(page, nw, moved(nw, 20, 20));
    expect(await colourOnMap(page, hexColour(PARCEL_OUTLINE.stroke), around(nw))).not.toBeNull();

    await cancelButton(page).click();
    await expect(parcels(page)).toBeChecked();
    await expect(parcelSummary(page).first()).toHaveText(PARCEL);
    await expectHighlight(page, await rowView(page, PARCEL)(parcelGeometry(PARCEL)));
  });

  for (const coverageOn of [false, true]) {
    const layer = `the coverage layer ${coverageOn ? 'on' : 'off'}`;
    test(`the highlight is away during each edit and back after it, with ${layer}`, async ({
      page,
    }) => {
      await coverage(page).setChecked(coverageOn);
      const imported = async () => rowView(page, PARCEL)(parcelGeometry(PARCEL));
      await selectRow(page, PARCEL);
      await expectHighlight(page, await imported());

      await startButton(page).click();
      await expectHighlight(page, null);
      await cancelButton(page).click();
      await expectHighlight(page, await imported());

      await startButton(page).click();
      const { nw } = await cornersOnMap(page, PARCEL);
      await drag(page, nw, moved(nw, 20, 20));
      await expectHighlight(page, null);
      // The thin line of the saved boundary shows where the draft left it.
      expect(await colourOnMap(page, hexColour(PARCEL_OUTLINE.stroke), around(nw))).not.toBeNull();
      expect(await colourOnMap(page, hexColour(SELECTION_HIGHLIGHT.stroke), around(nw))).toBeNull();

      await saveEdit(page);
      await expectHighlight(page, areaOf(await savedPointsOnMap(page, PARCEL)));
    });
  }

  test('the space beside the button belongs to the map', async ({ page }) => {
    await selectRow(page, PARCEL);
    const { x, y, width, height } = await box(startButton(page));
    const tagAt = (point: Point) =>
      page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, point);
    expect(await tagAt({ x: x + width / 2, y: y + height / 2 })).toBe('BUTTON');
    expect(await tagAt({ x: x + width + 50, y: y + height / 2 })).toBe('CANVAS');
  });

  test('a second edit starts from the saved boundary and keeps both changes', async ({ page }) => {
    await startEdit(page, PARCEL);
    const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
    // Inwards: the south-west corner is on no edge of the bounding box, so the view stays.
    const movedSw = moved(sw, 25, -25);
    await drag(page, sw, movedSw);
    await saveEdit(page);

    await startButton(page).click();
    await expect(editor(page)).toBeVisible();
    expect(await draftOnMap(page, around(movedSw))).not.toBeNull();
    expect(await draftOnMap(page, around(sw))).toBeNull();
    const movedNw = moved(nw, -40, 0);
    await drag(page, nw, movedNw);
    await saveEdit(page);
    await expectSavedPoints(page, PARCEL, [movedSw, se, ne, movedNw]);
  });

  test('a cancelled edit changes no stored data and asks nothing', async ({ page }) => {
    await startEdit(page, PARCEL);
    const before = await storedText(page);
    const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
    await drag(page, nw, moved(nw, -40, -20));
    await expect(saveButton(page)).toBeEnabled();
    await cancelButton(page).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(editor(page)).toHaveCount(0);
    expect(await draftOnMap(page)).toBeNull();
    await expect(map(page).locator('canvas')).not.toHaveCSS('cursor', 'move');
    expect(await storedText(page)).toBe(before);

    // The next edit starts from the saved boundary.
    await startButton(page).click();
    await expectDraftAround(page, [sw, se, ne, nw]);
    await expect(saveButton(page)).toBeDisabled();
  });

  test('a saved boundary is shown after a reload, beside an unchanged original', async ({
    page,
  }) => {
    await startEdit(page, PARCEL);
    const { geometryOriginal } = await storedParcel(page, PARCEL);
    const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
    const movedNw = moved(nw, -40, 0);
    await drag(page, nw, movedNw);
    await saveEdit(page);

    await openMap(page);
    const saved = await storedParcel(page, PARCEL);
    expect(JSON.stringify(saved.geometryOriginal)).toBe(JSON.stringify(geometryOriginal));
    await expectSavedPoints(page, PARCEL, [sw, se, ne, movedNw]);
    await selectRow(page, PARCEL);
    await expect
      .poll(async () => {
        const { highlight } = await drawnOnMap(page);
        return highlight ? highlight.right - highlight.left : 0;
      })
      .toBeGreaterThan(se.x - movedNw.x - HIGHLIGHT_TOLERANCE_PX);
  });
});

test.describe('who and what can be edited', () => {
  const FAR_SQUARE: Position[] = [
    [26.31, 44.62],
    [26.312, 44.62],
    [26.312, 44.622],
    [26.31, 44.622],
    [26.31, 44.62],
  ];
  const HOLE: Position[] = [
    [26.288, 44.614],
    [26.288, 44.616],
    [26.29, 44.616],
    [26.29, 44.614],
    [26.288, 44.614],
  ];

  for (const [name, addRing] of [
    ['two parts', (ring: Position[]) => [[ring], [FAR_SQUARE]]],
    ['a hole', (ring: Position[]) => [[ring, HOLE]]],
  ] as const) {
    test(`a parcel with ${name} has an explanation and no edit mode`, async ({ page }) => {
      await openMapWith(page, 'user-admin', (data) => ({
        parcels: withBoundary(data, PARCEL, (ring) => ({
          type: 'MultiPolygon',
          coordinates: addRing(ring),
        })),
      }));
      await selectRow(page, PARCEL);
      await expect(page.getByRole('status').filter({ hasText: NOT_EDITABLE })).toBeVisible();
      await expect(startButton(page)).toHaveCount(0);

      await selectRow(page, OTHER_PARCEL);
      await expect(page.getByText(NOT_EDITABLE)).toHaveCount(0);
      await expect(startButton(page)).toBeVisible();
    });
  }

  test('a farmer without the permission has no edit control', async ({ page }) => {
    await openMapWith(page, 'user-farmer', (data) => ({ users: withoutEditPermission(data) }));
    await selectRow(page, FARMER_PARCEL);
    await expect(parcelSummary(page).first()).toHaveText(FARMER_PARCEL);
    await expect(startButton(page)).toHaveCount(0);
    await expect(editor(page)).toHaveCount(0);
  });

  test('a farmer without the permission has no reset control for an edited parcel', async ({
    page,
  }) => {
    await openMapWith(page, 'user-farmer', (data) => ({
      users: withoutEditPermission(data),
      parcels: data.parcels.map((parcel) =>
        parcel.number === FARMER_PARCEL
          ? { ...parcel, geometryModified: parcel.geometryOriginal }
          : parcel,
      ),
    }));
    await selectRow(page, FARMER_PARCEL);
    await expect(parcelSummary(page).first()).toHaveText(FARMER_PARCEL);
    await expect(resetButton(page)).toHaveCount(0);
    await expect(startButton(page)).toHaveCount(0);
  });

  test('a farmer without the permission sees the warning, but no explanation', async ({ page }) => {
    await openMapWith(page, 'user-farmer', (data) => ({
      users: withoutEditPermission(data),
      crops: data.crops.map((crop) =>
        crop.parcelId === `parcel-${FARMER_PARCEL}` ? { ...crop, cultivatedAreaHa: 50 } : crop,
      ),
      parcels: withBoundary(data, FARMER_PARCEL, (ring) => ({
        type: 'MultiPolygon',
        coordinates: [[ring], [FAR_SQUARE]],
      })),
    }));
    await selectRow(page, FARMER_PARCEL);
    await expect(warning(page).getByRole('listitem').first()).toHaveText(
      'cultura Grâu, cu 50,00 ha',
    );
    await expect(page.getByText(NOT_EDITABLE)).toHaveCount(0);
  });
});

test.describe('a boundary that only an import can have', () => {
  const openWith = (page: Page, change: (ring: Position[]) => AreaGeometry) =>
    openMapWith(page, 'user-admin', (data) => ({ parcels: withBoundary(data, PARCEL, change) }));

  test('a boundary that crosses itself opens, and can be saved after a repair', async ({
    page,
  }) => {
    await openWith(page, ([sw = [], se = [], ne = [], nw = []]) => ({
      type: 'Polygon',
      coordinates: [[sw, ne, se, nw, sw]],
    }));
    await startEdit(page, PARCEL);
    await expect(editor(page).getByRole('alert')).toHaveText(CROSSING);
    await expect(saveButton(page)).toBeDisabled();

    const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
    // Not a corner at the top: the message and the warning about the tiny area cover those.
    await page.mouse.click(se.x, se.y, { button: 'right' });
    await expect(editor(page).getByRole('alert')).toHaveCount(0);
    await saveEdit(page);
    await expectSavedPoints(page, PARCEL, [sw, ne, nw]);
  });

  for (const [name, change] of [
    [
      'a repeated corner',
      (ring: Position[]): AreaGeometry => ({
        type: 'Polygon',
        // The north-west corner is the last point before the closing one.
        coordinates: [[...ring.slice(0, 4), ...ring.slice(3)]],
      }),
    ],
    [
      'a height on each point',
      (ring: Position[]): AreaGeometry => ({
        type: 'Polygon',
        coordinates: [ring.map((position) => [...position, 85])],
      }),
    ],
    [
      'one part in a multi-polygon',
      (ring: Position[]): AreaGeometry => ({ type: 'MultiPolygon', coordinates: [[ring]] }),
    ],
  ] as const) {
    test(`a drag can be saved for ${name}`, async ({ page }) => {
      await openWith(page, change);
      await startEdit(page, PARCEL);
      const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
      const movedNw = moved(nw, -40, 0);
      await drag(page, nw, movedNw);
      await saveEdit(page);
      expect((await storedParcel(page, PARCEL)).geometryModified?.type).toBe('Polygon');
      await expectSavedPoints(page, PARCEL, [sw, se, ne, movedNw]);
    });
  }
});

test.describe('after a save', () => {
  test.beforeEach(async ({ page }) => {
    await openMap(page);
  });

  test('every view follows a larger boundary', async ({ page }) => {
    const uninsuredBefore = await uninsuredHa(page);
    await openMapScreen(page);
    await startEdit(page, PARCEL);
    const { nw } = await cornersOnMap(page, PARCEL);
    await drag(page, nw, moved(nw, -50, -20));
    await saveEdit(page);

    const shown = (await cell(page, PARCEL, AREA_COLUMN).textContent()) ?? '';
    const areaHa = parseDecimal(shown) ?? 0;
    expect(areaHa).toBeGreaterThan(33);
    await expect(parcelSummary(page).nth(AREA_IN_SUMMARY)).toHaveText(`${shown} ha`);
    await expect(cell(page, PARCEL, STATUS_COLUMN)).toHaveText('Necesită atenție');
    await expect(parcelSummary(page).last()).toHaveText('Necesită atenție');
    await expect(warning(page)).toHaveCount(0);

    const grown = (await uninsuredHa(page)) - uninsuredBefore;
    expect(Math.abs(grown - (areaHa - 30.9))).toBeLessThan(AREA_TOLERANCE_HA);
  });

  test('the warning ends when the parcel is large enough again', async ({ page }) => {
    await startEdit(page, PARCEL);
    const { sw } = await cornersOnMap(page, PARCEL);
    // Inwards: this corner is on no edge of the bounding box, so the view stays.
    const inside = moved(sw, 25, -25);
    await drag(page, sw, inside);
    await saveEdit(page);
    await expect(warning(page)).toBeVisible();

    await startButton(page).click();
    await drag(page, inside, moved(sw, -15, 0));
    await saveEdit(page);
    await expect(warning(page)).toHaveCount(0);
  });

  for (const [number, records] of [
    [PARCEL, [/^cultura Porumb, cu 30,90 ha$/, /^polița DEMO-\d+, cu 30,90 ha$/]],
    [CROP_ONLY_PARCEL, [/^cultura Rapiță, cu 32,71 ha$/]],
  ] as const) {
    test(`a warning names the larger records of parcel ${number}`, async ({ page }) => {
      await selectRow(page, number);
      await expect(warning(page)).toHaveCount(0);
      await startEdit(page, number);
      const { nw } = await cornersOnMap(page, number);
      await drag(page, nw, moved(nw, 15, 25));
      await saveEdit(page);

      const area = (await cell(page, number, AREA_COLUMN).textContent()) ?? '';
      await expect(warning(page)).toContainText(
        `Suprafața parcelei, de ${area} ha, este mai mică decât:`,
      );
      await expect(warning(page).getByRole('listitem')).toHaveText([...records]);
      await selectRow(page, OTHER_PARCEL);
      await expect(warning(page)).toHaveCount(0);
    });
  }
});

test.describe('while an edit is open', () => {
  test('the editor without messages covers no part of the parcel', async ({ page }) => {
    await openMap(page);
    await startEdit(page, PARCEL);
    const { y, height } = await box(editor(page));
    const { top } = await rowView(page, PARCEL)(parcelGeometry(PARCEL));
    expect(y + height).toBeLessThan(top);
  });

  test('the longest legend covers no part of the editor', async ({ page }) => {
    // Every crop and a parcel without one: more entries than the demo data has.
    await openMapWith(page, 'user-admin', ({ crops, parcels: all }) => ({
      crops: CROP_TYPES.flatMap((type, index) => {
        const crop = crops.find(({ parcelId }) => parcelId === all[index]?.id);
        return crop ? [{ ...crop, type }] : [];
      }),
    }));
    await coverage(page).check();
    await startEdit(page, PARCEL);
    const { se, ne, nw } = await cornersOnMap(page, PARCEL);
    await drag(page, nw, moved(middle(se, ne), 60, 0));
    await expect(editor(page).getByRole('alert')).toHaveText(CROSSING);

    const legend = page.getByRole('region', { name: 'Legendă' });
    // The blocks, the crops, "no crop" and the three statuses.
    await expect(legend.getByRole('listitem')).toHaveCount(1 + CROP_TYPES.length + 1 + 3);
    const a = await box(legend);
    const b = await box(editor(page));
    const overlap =
      a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    expect(overlap).toBe(false);
  });

  test('the other controls are locked, and work again after the save', async ({ page }) => {
    await openMap(page);
    await startEdit(page, PARCEL);
    const { nw } = await cornersOnMap(page, PARCEL);
    await drag(page, nw, moved(nw, -20, 0));

    const rowText = page.getByText(OTHER_PARCEL, { exact: true });
    const treeText = page.getByText(ILFOV_RO, { exact: true }).first();
    for (const locked of [rowText, treeText]) {
      const { x, y, width, height } = await box(locked);
      await page.mouse.click(x + width / 2, y + height / 2);
    }
    for (const toggle of [blocks(page), parcels(page), coverage(page)]) {
      await expect(toggle).toBeDisabled();
    }
    await expect(accountMenu(page)).toBeDisabled();
    await expect(editor(page)).toBeVisible();
    await expect(parcelSummary(page).first()).toHaveText(PARCEL);

    await saveEdit(page);
    await expect(client(page, ILFOV_RO)).not.toHaveAttribute('aria-current', 'true');
    await selectRow(page, OTHER_PARCEL);
    await expect(parcelSummary(page).first()).toHaveText(OTHER_PARCEL);
    await client(page, ILFOV_RO).click();
    await expect(client(page, ILFOV_RO)).toHaveAttribute('aria-current', 'true');
    await blocks(page).uncheck();
    await switchAccount(page, 'user-farmer');
    await expect(accountMenu(page)).toContainText('Fermier');
  });

  for (const slowdown of [1, 6]) {
    test(`"Back" asks once, with a CPU ${String(slowdown)} times slower`, async ({ page }) => {
      const session = await page.context().newCDPSession(page);
      await session.send('Emulation.setCPUThrottlingRate', { rate: slowdown });
      await page.goto('/');
      await openMapScreen(page);
      await startEdit(page, PARCEL);
      const { sw, se, ne, nw } = await cornersOnMap(page, PARCEL);
      const movedNw = moved(nw, -40, -20);
      await drag(page, nw, movedNw);

      await page.goBack();
      await leaveQuestion(page).getByRole('button', { name: 'Renunță' }).click();
      await expect(leaveQuestion(page)).toHaveCount(0);
      await expectDraftAround(page, [sw, se, ne, movedNw]);
      await expect(saveButton(page)).toBeEnabled();

      await page.goBack();
      await leaveQuestion(page).getByRole('button', { name: 'Părăsește harta' }).click();
      await expect(page.getByRole('heading', { name: 'Panou general' })).toBeVisible();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await switchAccount(page, 'user-farmer');
      await expect(accountMenu(page)).toContainText('Fermier');
      await openMapScreen(page);
      await expect(editor(page)).toHaveCount(0);
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });
  }

  test('leaving to a screen that redirects asks only once', async ({ page }) => {
    await page.goto('/');
    await openScreen(page, 'Import SHP');
    await openMapScreen(page);
    await switchAccount(page, 'user-farmer');
    await startEdit(page, FARMER_PARCEL);

    await page.goBack();
    await leaveQuestion(page).getByRole('button', { name: 'Părăsește harta' }).click();
    // The farmer may not import, so that screen sends him to the dashboard.
    await expect(page.getByRole('heading', { name: 'Panou general' })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(accountMenu(page)).toBeEnabled();
  });
});
