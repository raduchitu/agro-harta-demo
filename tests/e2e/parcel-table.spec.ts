import { expect, test, type Page } from '@playwright/test';
import type { Polygon } from 'geojson';
import type { Company, DemoData, Parcel } from '@/domain/types';
import { STORAGE_KEY, STORE_VERSION } from '@/store/createAppStore';
import {
  blockDetails,
  box,
  clickMiddle,
  client,
  drawnOnMap,
  expectRows,
  fitTo,
  map,
  openMap,
  pan,
  panel,
  panelBar,
  parcelCount,
  parcelGeometry,
  parcels,
  parcelSummary,
  rowView,
  scale,
  SEED,
  settledMapImage,
  stubTiles,
  switchAccount,
  table,
  tableFilter,
  tableRow,
  tableRows,
  tableSearch,
  zoomIn,
  zoomOut,
  type Area,
} from './support/map';

const ILFOV_RO = 'RO900000007';
const SUMMARY_001 = ['001', 'Maria Ionescu (demo)', ILFOV_RO, '30,90 ha', 'Porumb', 'Asigurată'];
/** Half of the highlight's width, and the blending at its edge. */
const HIGHLIGHT_TOLERANCE_PX = 5;

const treeClearFilter = (page: Page) => page.getByRole('button', { name: 'Șterge filtrul' });
const clearFilters = (page: Page) =>
  page.getByRole('button', { name: 'Șterge căutarea și filtrele' });
const markedRows = (page: Page) => table(page).locator('tr[aria-current="true"]');
const selectRow = (page: Page, number: string) =>
  tableRow(page, number).getByRole('button').click();
const highlight = async (page: Page) => (await drawnOnMap(page)).highlight;

/** Only this row is marked, and it is completely visible below the column names. */
async function expectRowInView(page: Page, number: string) {
  await expect(markedRows(page)).toHaveCount(1);
  await expect(markedRows(page).getByRole('button')).toHaveText(number);
  await expect(markedRows(page)).toBeInViewport({ ratio: 1 });
  const header = await box(table(page).locator('thead'));
  const row = await box(markedRows(page));
  expect(row.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
}

async function expectNothingSelected(page: Page) {
  await expect(markedRows(page)).toHaveCount(0);
  await expect(parcelSummary(page)).toHaveCount(0);
  await expect.poll(() => highlight(page)).toBeNull();
}

/** The highlight surrounds this area and nothing else. */
async function expectHighlight(page: Page, area: Area) {
  await expect
    .poll(async () => {
      const drawn = await highlight(page);
      if (!drawn) return 'no highlight';
      const edges = ['left', 'top', 'right', 'bottom'] as const;
      return edges.filter((edge) => Math.abs(drawn[edge] - area[edge]) > HIGHLIGHT_TOLERANCE_PX);
    })
    .toEqual([]);
}

/** Only this parcel is highlighted: in the middle of the map, completely in view, at "500 m". */
async function expectRowView(page: Page, number: string) {
  await expect(scale(page)).toHaveText('500 m');
  const area = rowView(page, number)(parcelGeometry(number));
  await expectHighlight(page, await area);
  const { left, top, right, bottom } = await area;
  const { x, y, width, height } = await box(map(page));
  expect(left).toBeGreaterThan(x);
  expect(top).toBeGreaterThan(y);
  expect(right).toBeLessThan(x + width);
  expect(bottom).toBeLessThan(y + height);
}

/** The field road between two neighbouring parcels, from west to east. */
function roadBetween(west: string, east: string): Polygon {
  const corners = (number: string) => {
    const { type, coordinates } = parcelGeometry(number);
    const [southWest, southEast, northEast, northWest] =
      type === 'Polygon' ? (coordinates[0] ?? []) : [];
    if (!southWest || !southEast || !northEast || !northWest) throw new Error('Not a strip');
    return { southWest, southEast, northEast, northWest };
  };
  const { southEast, northEast } = corners(west);
  const { southWest, northWest } = corners(east);
  return {
    type: 'Polygon',
    coordinates: [[southEast, southWest, northWest, northEast, southEast]],
  };
}

/** Fits the map to the parcels of an RO identifier. Returns a function that clicks one of them. */
async function parcelClicker(page: Page, roCode: string) {
  const areaOf = await fitTo(page, roCode);
  return async (number: string) => {
    await clickMiddle(page, await areaOf(parcelGeometry(number)));
  };
}

async function openScreen(page: Page, name: string) {
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  await nav.getByRole('link', { name, exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
  await openMap(page);
});

test('a click on a parcel marks its row and keeps the map still', async ({ page }) => {
  const areaOf = await fitTo(page, ILFOV_RO);
  for (const number of ['001', '003']) {
    const area = await areaOf(parcelGeometry(number));
    await clickMiddle(page, area);
    await expectRowInView(page, number);
    // Calculated for the view before the click, so it also proves that the map did not move.
    await expectHighlight(page, area);
  }
});

test('a click on a parcel scrolls to its row in a long table', async ({ page }) => {
  // The view of one parcel also shows its neighbours.
  await selectRow(page, '032');
  await expectRowView(page, '032');
  const areaOf = rowView(page, '032');
  // Up from the last row, so that the column names could cover row 031.
  await tableRow(page, '040').scrollIntoViewIfNeeded();
  await expect(tableRow(page, '031')).not.toBeInViewport();
  await clickMiddle(page, await areaOf(parcelGeometry('031')));
  await expectRowInView(page, '031');
});

test('a click on a parcel clears the search and filters that hide its row', async ({ page }) => {
  const clickParcel = await parcelClicker(page, ILFOV_RO);
  await tableSearch(page).fill('Nuci');
  await tableFilter(page, 'Județ').selectOption('Ilfov');
  await expect(tableRow(page, '001')).toHaveCount(0);
  await clickParcel('001');
  await expect(tableSearch(page)).toHaveValue('');
  await expect(tableFilter(page, 'Județ')).toHaveValue('');
  await expectRowInView(page, '001');

  // The same parcel again, after another search hid it.
  await tableSearch(page).fill('Nuci');
  await expect(markedRows(page)).toHaveCount(0);
  await clickParcel('001');
  await expect(tableSearch(page)).toHaveValue('');
  await expectRowInView(page, '001');
});

test('a click on a parcel keeps a search that shows its row', async ({ page }) => {
  const clickParcel = await parcelClicker(page, ILFOV_RO);
  await tableSearch(page).fill('Moara');
  await clickParcel('001');
  await expectRowInView(page, '001');
  await expect(tableSearch(page)).toHaveValue('Moara');
});

test('a collapsed table stays collapsed and shows the row when it opens', async ({ page }) => {
  const areaOf = await fitTo(page, 'RO900000005');
  await panelBar(page, 'Tabel parcele').click();
  await expect(panel(page, 'Tabel parcele')).toBeHidden();
  await settledMapImage(page);
  await clickMiddle(page, await areaOf(parcelGeometry('033')));
  await expect(parcelSummary(page).first()).toHaveText('033');
  await expect(panel(page, 'Tabel parcele')).toBeHidden();
  // All 40 rows, so that row 033 is far down.
  await treeClearFilter(page).click();
  await panelBar(page, 'Tabel parcele').click();
  await expect(tableRows(page)).toHaveCount(40);
  await expectRowInView(page, '033');
});

test('a click on a row shows a small and the largest parcel at the same scale', async ({
  page,
}) => {
  for (const number of ['030', '025']) {
    await selectRow(page, number);
    await expectRowInView(page, number);
    await expectRowView(page, number);
  }
});

test('a click on the row of a very small parcel enlarges it to half of the map', async ({
  page,
}) => {
  // About 200 m from west to east and 80 m high, in an empty block near Grădiștea.
  const [west, south, east, north] = [26.33, 44.64, 26.33252, 44.64072];
  const small: Parcel = {
    id: 'parcel-900',
    number: '900',
    roIdentifierId: 'ro-07',
    importId: 'import-ro-07',
    county: 'Ilfov',
    locality: 'Grădiștea',
    geometryOriginal: {
      type: 'Polygon',
      coordinates: [
        [
          [west, south],
          [east, south],
          [east, north],
          [west, north],
          [west, south],
        ],
      ],
    },
    geometryModified: null,
    originalAttributes: {},
  };
  // The demo data has no such parcel, so put one in the stored state before the page loads.
  const stored = {
    state: { data: { ...SEED, parcels: [...SEED.parcels, small] }, currentUserId: 'user-admin' },
    version: STORE_VERSION,
  };
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
    STORAGE_KEY,
    JSON.stringify(stored),
  ] as const);
  await openMap(page);
  await expect(tableRows(page)).toHaveCount(41);

  // The width limits the zoom here, and it shrinks when the click opens the panel.
  await panelBar(page, 'Detalii').click();
  await expect(panel(page, 'Detalii')).toBeHidden();
  await settledMapImage(page);
  await selectRow(page, '900');
  await expect(panel(page, 'Detalii')).toBeVisible();
  await expectRowInView(page, '900');
  await expect(scale(page)).toHaveText('30 m');
  const drawn = await highlight(page);
  if (!drawn) throw new Error('No highlight');
  const { x, y, width, height } = await box(map(page));
  expect(drawn.left).toBeGreaterThan(x);
  expect(drawn.right).toBeLessThan(x + width);
  const share = Math.max((drawn.right - drawn.left) / width, (drawn.bottom - drawn.top) / height);
  expect(share).toBeGreaterThan(0.4);
  expect(share).toBeLessThan(0.6);
  expect(Math.abs((drawn.left + drawn.right) / 2 - (x + width / 2))).toBeLessThan(5);
  expect(Math.abs((drawn.top + drawn.bottom) / 2 - (y + height / 2))).toBeLessThan(5);
});

test('a second click on the same row brings the parcel back after a drag and a zoom', async ({
  page,
}) => {
  await selectRow(page, '030');
  await expectRowView(page, '030');
  for (const move of [pan, zoomIn, zoomOut]) {
    await move(page);
    await selectRow(page, '030');
    await expectRowView(page, '030');
  }
});

test('a click on a row turns the parcel layer on', async ({ page }) => {
  await parcels(page).uncheck();
  await selectRow(page, '030');
  await expect(parcels(page)).toBeChecked();
  await expectRowView(page, '030');
});

test('turning the parcel layer off clears the parcel for good', async ({ page }) => {
  await selectRow(page, '030');
  await expectRowView(page, '030');
  await parcels(page).uncheck();
  await expectNothingSelected(page);
  await expect(tableRows(page)).toHaveCount(40);
  await parcels(page).check();
  await expectNothingSelected(page);
  await expect(tableRows(page)).toHaveCount(40);
});

test('a client filter clears the parcel that it excludes and keeps the others', async ({
  page,
}) => {
  await selectRow(page, '030');
  await client(page, 'RO900000008').click();
  await expectRowInView(page, '030');
  await expect(parcelSummary(page).first()).toHaveText('030');
  expect(await highlight(page)).not.toBeNull();

  await client(page, 'Agro Farm SRL (demo)').click();
  await expectNothingSelected(page);
  await treeClearFilter(page).click();
  await expectNothingSelected(page);
});

test('the table starts in the order of the numbers and sorts by area', async ({ page }) => {
  await expectRows(
    page,
    SEED.parcels.map(({ number }) => number),
  );
  const header = (name: string) => table(page).getByRole('columnheader', { name });
  await expect(header('Număr')).toHaveAttribute('aria-sort', 'ascending');

  await tableSearch(page).fill('Amara');
  const byArea = ['020', '019', '018', '017', '016'];
  await header('Suprafață').getByRole('button').click();
  await expect(header('Suprafață')).toHaveAttribute('aria-sort', 'ascending');
  await expectRows(page, byArea);
  await header('Suprafață').getByRole('button').click();
  await expect(header('Suprafață')).toHaveAttribute('aria-sort', 'descending');
  await expectRows(page, byArea.toReversed());
});

test('the county, crop and status filters work together', async ({ page }) => {
  await tableFilter(page, 'Județ').selectOption('Ialomița');
  await expect(tableRows(page)).toHaveCount(10);
  await tableFilter(page, 'Cultură').selectOption('Grâu');
  await expectRows(page, ['016', '019', '023', '025']);
  await tableFilter(page, 'Asigurare').selectOption('Necesită atenție');
  await expectRows(page, ['016', '025']);
});

test('the table lists the same parcels as the map under a client', async ({ page }) => {
  await client(page, 'Agro Farm SRL (demo)').click();
  await expect(parcelCount(page)).toHaveText('10 parcele vizibile');
  await expect(tableRows(page)).toHaveCount(10);
  for (const row of await tableRows(page).all()) {
    await expect(row).toContainText('Agro Farm SRL (demo)');
  }
  // The lists do not shrink with the client.
  await expect(tableFilter(page, 'Județ').getByRole('option')).toHaveCount(6);
});

test('the search ignores case and diacritics', async ({ page }) => {
  await tableSearch(page).fill('STEFAN voda');
  await expectRows(page, ['013', '014', '015']);
});

test('a search changes neither the map nor the selected parcel', async ({ page }) => {
  const before = await settledMapImage(page);
  await tableSearch(page).fill('Amara');
  await expect(tableRows(page)).toHaveCount(5);
  await expect(parcelCount(page)).toHaveText('40 de parcele vizibile');
  expect((await settledMapImage(page)) === before).toBe(true);
  await tableSearch(page).fill('');

  await selectRow(page, '030');
  await expectRowView(page, '030');
  const selected = await settledMapImage(page);
  for (const [text, marked] of [
    ['Amara', 0],
    ['', 1],
  ] as const) {
    await tableSearch(page).fill(text);
    await expect(markedRows(page)).toHaveCount(marked);
    await expect(parcelSummary(page).first()).toHaveText('030');
    expect((await settledMapImage(page)) === selected).toBe(true);
  }
});

test('a table without matches offers to clear the search and filters', async ({ page }) => {
  await tableFilter(page, 'Județ').selectOption('Ilfov');
  await tableSearch(page).fill('Amara');
  await expect(tableRows(page)).toHaveCount(0);
  await expect(panel(page, 'Tabel parcele')).toContainText('Nicio parcelă nu corespunde');
  await page.getByRole('button', { name: 'Șterge căutarea și filtrele' }).click();
  await expect(tableRows(page)).toHaveCount(40);
  await expect(tableSearch(page)).toHaveValue('');
  await expect(tableFilter(page, 'Județ')).toHaveValue('');
});

test('a search without matches under a client offers to clear it', async ({ page }) => {
  await client(page, 'Agro Farm SRL (demo)').click();
  await tableSearch(page).fill('xyz');
  await expect(tableRows(page)).toHaveCount(0);
  await expect(panel(page, 'Tabel parcele')).toContainText('Nicio parcelă nu corespunde');
  await clearFilters(page).click();
  await expect(tableRows(page)).toHaveCount(10);
});

const EMPTY_COMPANY: Company = {
  id: 'company-900',
  name: 'Companie Goală (demo)',
  taxId: 'RO90000009',
  county: 'Ialomița',
  holdingId: null,
};
const EMPTY_RO_CODE = 'RO900000099';

/** The demo data has no client without parcels, so put one in the stored state and load the page. */
async function openMapWithEmptyCompany(
  page: Page,
  {
    currentUserId = 'user-admin',
    users = SEED.users,
  }: Partial<Pick<DemoData, 'users'>> & {
    currentUserId?: string;
  } = {},
) {
  const data: DemoData = {
    ...SEED,
    users,
    companies: [...SEED.companies, EMPTY_COMPANY],
    roIdentifiers: [
      ...SEED.roIdentifiers,
      { id: 'ro-900', code: EMPTY_RO_CODE, owner: { kind: 'company', id: EMPTY_COMPANY.id } },
    ],
  };
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
    STORAGE_KEY,
    JSON.stringify({ state: { data, currentUserId }, version: STORE_VERSION }),
  ] as const);
  await openMap(page);
}

async function expectNoParcelsMessage(page: Page) {
  await expect(panel(page, 'Tabel parcele')).toContainText(
    'Nu există parcele pentru selecția curentă.',
  );
  await expect(panel(page, 'Tabel parcele')).not.toContainText('Nicio parcelă nu corespunde');
  await expect(tableRows(page)).toHaveCount(0);
  await expect(clearFilters(page)).toHaveCount(0);
}

for (const name of [EMPTY_COMPANY.name, EMPTY_RO_CODE]) {
  test(`the table says that ${name} has no parcels`, async ({ page }) => {
    await openMapWithEmptyCompany(page);
    await expect(tableRows(page)).toHaveCount(40);
    await client(page, name).click();
    await expectNoParcelsMessage(page);
  });
}

test('a client without parcels keeps the search and gets the same message', async ({ page }) => {
  await openMapWithEmptyCompany(page);
  await tableSearch(page).fill('Amara');
  await expect(tableRows(page)).toHaveCount(5);
  await client(page, EMPTY_COMPANY.name).click();
  await expectNoParcelsMessage(page);
  await expect(tableSearch(page)).toHaveValue('Amara');
  await expect(table(page).getByRole('columnheader')).toHaveCount(8);
  await treeClearFilter(page).click();
  await expect(tableRows(page)).toHaveCount(5);
});

test('a user whose clients have no parcels reads so without a client filter', async ({ page }) => {
  await openMapWithEmptyCompany(page, {
    currentUserId: 'user-company',
    users: SEED.users.map((user) =>
      user.id === 'user-company'
        ? { ...user, scope: [{ kind: 'company', id: EMPTY_COMPANY.id }] }
        : user,
    ),
  });
  await expect(client(page, EMPTY_COMPANY.name)).toBeVisible();
  await expectNoParcelsMessage(page);
});

test('a switch and a reset clear the search and filters; another screen keeps them', async ({
  page,
}) => {
  await tableFilter(page, 'Județ').selectOption('Constanța');
  await switchAccount(page, 'user-farmer');
  await expectRows(page, ['019', '020', '024', '025']);
  await expect(tableFilter(page, 'Județ')).toHaveValue('');

  await tableSearch(page).fill('Amara');
  await expectRows(page, ['019', '020']);
  await page.getByRole('button', { name: /^Cont:/ }).click();
  await page.getByRole('button', { name: 'Resetează datele demo' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Resetează' }).click();
  await expectRows(page, ['019', '020', '024', '025']);
  await expect(tableSearch(page)).toHaveValue('');

  // Story 5.2: the search and filters stay when the map screen is left (E05-REQ-18).
  await tableSearch(page).fill('Amara');
  await openScreen(page, 'Clienți');
  await openScreen(page, 'Hartă');
  await expectRows(page, ['019', '020']);
  await expect(tableSearch(page)).toHaveValue('Amara');
});

test('the right panel shows a summary of the parcel', async ({ page }) => {
  await selectRow(page, '001');
  await expect(parcelSummary(page)).toHaveText(SUMMARY_001);
  const cells = tableRow(page, '001').getByRole('cell');
  await expect(cells).toHaveText([
    '001',
    'Maria Ionescu (demo)',
    ILFOV_RO,
    'Ilfov',
    'Moara Vlăsiei',
    '30,90',
    'Porumb',
    'Asigurată',
  ]);
});

test('a selection on the map and in the table opens the collapsed right panel', async ({
  page,
}) => {
  const areaOf = await fitTo(page, ILFOV_RO);
  await panelBar(page, 'Detalii').click();
  await expect(panel(page, 'Detalii')).toBeHidden();
  await settledMapImage(page);
  await clickMiddle(page, await areaOf(parcelGeometry('001')));
  await expect(parcelSummary(page)).toHaveText(SUMMARY_001);

  await panelBar(page, 'Detalii').click();
  await expect(panel(page, 'Detalii')).toBeHidden();
  await settledMapImage(page);
  await selectRow(page, '003');
  await expect(parcelSummary(page).first()).toHaveText('003');
  await expectRowView(page, '003');
});

test("a farmer does not find another client's parcel", async ({ page }) => {
  await switchAccount(page, 'user-farmer');
  await expectRows(page, ['019', '020', '024', '025']);
  await tableSearch(page).fill('001');
  await expect(tableRows(page)).toHaveCount(0);
});

test('a click on a block and on empty map clear the row', async ({ page }) => {
  await selectRow(page, '017');
  await expectRowView(page, '017');
  // The road is only about 3 pixels wide until the map is zoomed in.
  await zoomIn(page);
  await zoomIn(page);
  const areaOf = rowView(page, '017', 2);
  await clickMiddle(page, await areaOf(roadBetween('016', '017')));
  await expect(blockDetails(page).first()).toHaveText('IL-0001');
  await expect(markedRows(page)).toHaveCount(0);
  await expect(parcelSummary(page)).toHaveCount(0);

  await selectRow(page, '017');
  await expectRowView(page, '017');
  await expect(blockDetails(page)).toHaveCount(0);
  const { x, y, width } = await box(map(page));
  // North of the block, beside the zoom buttons.
  await page.mouse.click(x + width - 80, y + 10);
  await expectNothingSelected(page);
});

test('the parcel is still selected after a visit to another screen', async ({ page }) => {
  await selectRow(page, '030');
  await openScreen(page, 'Clienți');
  await expect(map(page)).toHaveCount(0);
  await openScreen(page, 'Hartă');
  await expectRowInView(page, '030');
  await expect(parcelSummary(page).first()).toHaveText('030');
});

test('map and table agree on five parcels selected alternately', async ({ page }) => {
  const areaOf = await fitTo(page, ILFOV_RO);
  for (const [number, where] of [
    ['001', 'map'],
    ['004', 'table'],
    ['002', 'map'],
    ['005', 'table'],
    ['003', 'map'],
  ] as const) {
    if (where === 'table') {
      await selectRow(page, number);
    } else {
      await client(page, ILFOV_RO).click();
      await settledMapImage(page);
      await clickMiddle(page, await areaOf(parcelGeometry(number)));
    }
    await expectRowInView(page, number);
    await expect(parcelSummary(page).first()).toHaveText(number);
    if (where === 'table') await expectRowView(page, number);
    else await expectHighlight(page, await areaOf(parcelGeometry(number)));
  }
});

test('the keyboard alone selects a row', async ({ page }) => {
  await tableRow(page, '030').getByRole('button').focus();
  await page.keyboard.press('Enter');
  await expectRowInView(page, '030');
  await expectRowView(page, '030');
});
