import { expect, test, type Page } from '@playwright/test';
import { generateSeed } from '@/data/generateSeed';
import { currentCrop } from '@/domain/parcel';
import { CROP_TYPES, type CoverageStatus, type DemoData } from '@/domain/types';
import { today } from '@/lib/dates';
import common from '@/lib/locale.ro';
import type { PolygonStyle } from '@/map';
import { parcelStyle } from '@/map/layers/cropStyle';
import { coverageStyle } from '@/map/layers/insurance';
import { BLOCK_STYLE } from '@/map/layers/physicalBlocks';
import { STORAGE_KEY, STORE_VERSION } from '@/store/createAppStore';
import { expectColour } from './support/colours';
import {
  box,
  clickMiddle,
  client,
  drawnOnMap,
  expectRows,
  fitTo,
  map,
  openMap,
  parcelCount,
  parcelGeometry,
  parcels,
  parcelSummary,
  scale,
  SEED,
  stubTiles,
  switchAccount,
  table,
  tableRow,
  type Area,
} from './support/map';

const STATUS_NAMES = ['Asigurată', 'Neasigurată', 'Necesită atenție'];
/** The column of the status in the parcel table. */
const STATUS_COLUMN = 7;
/** The RO identifier of parcels 001 to 005. */
const ILFOV_RO = 'RO900000007';
/** Half of the highlight's width, and the blending at its edge. */
const HIGHLIGHT_TOLERANCE_PX = 5;

const coverage = (page: Page) => page.getByRole('checkbox', { name: 'Asigurări' });
const legend = (page: Page) => page.getByRole('region', { name: 'Legendă' });
const legendEntries = (page: Page) => legend(page).getByRole('listitem');
const selectRow = (page: Page, number: string) =>
  tableRow(page, number).getByRole('button').click();

/** The fills of a parcel without the coverage layer. */
function cropFills(number: string): PolygonStyle[] {
  const parcel = SEED.parcels.find((candidate) => candidate.number === number);
  return [BLOCK_STYLE, parcelStyle(currentCrop(SEED.crops, parcel?.id ?? '')?.type)];
}

/** The map shows the parcel in the colour of this status, and the table names the same status. */
async function expectCoverage(page: Page, number: string, status: CoverageStatus) {
  await selectRow(page, number);
  await expect(tableRow(page, number).getByRole('cell').nth(STATUS_COLUMN)).toHaveText(
    common.coverage[status],
  );
  await expectColour(page, number, [...cropFills(number), coverageStyle(status)]);
}

/** The table and the right panel show this parcel as the selected one. */
async function expectSelected(page: Page, number: string) {
  const marked = table(page).locator('tr[aria-current="true"]');
  await expect(marked).toHaveCount(1);
  await expect(marked.getByRole('button')).toHaveText(number);
  await expect(parcelSummary(page).first()).toHaveText(number);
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

/** Opens the map with changed demo data of today. */
async function openMapWith(page: Page, change: (data: DemoData) => Partial<DemoData>) {
  const seed = generateSeed({ referenceDate: today() });
  const data: DemoData = { ...seed, ...change(seed) };
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
    STORAGE_KEY,
    JSON.stringify({ state: { data, currentUserId: 'user-admin' }, version: STORE_VERSION }),
  ] as const);
  await openMap(page);
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
});

test('the coverage layer has a toggle and is off at the start', async ({ page }) => {
  await openMap(page);
  await expect(coverage(page)).not.toBeChecked();
  for (const name of STATUS_NAMES) await expect(legend(page)).not.toContainText(name);
  for (const number of ['001', '002', '004']) {
    await selectRow(page, number);
    await expectColour(page, number, cropFills(number));
  }
});

test('parcels are green, red or orange by the status in the table', async ({ page }) => {
  await openMap(page);
  await coverage(page).check();
  await expectCoverage(page, '001', 'insured');
  await expectCoverage(page, '002', 'uninsured');
  await expectCoverage(page, '004', 'attention');
});

test('with a client selected, only its parcels have coverage colours', async ({ page }) => {
  await openMap(page);
  await coverage(page).check();
  await client(page, 'Agro Farm SRL (demo)').click();
  const statuses: Record<string, CoverageStatus> = {
    '006': 'uninsured',
    '007': 'attention',
    '008': 'insured',
    '009': 'uninsured',
    '016': 'attention',
    '017': 'insured',
    '018': 'uninsured',
    '021': 'insured',
    '022': 'attention',
    '023': 'insured',
  };
  await expectRows(page, Object.keys(statuses).sort());
  for (const [number, status] of Object.entries(statuses)) {
    await expectCoverage(page, number, status);
  }

  // Parcels of a farmer in the same block: only the block is drawn there.
  await selectRow(page, '018');
  for (const number of ['019', '020']) await expectColour(page, number, [BLOCK_STYLE], '018');
});

test('the legend explains the three statuses while the layer is on', async ({ page }) => {
  await openMap(page);
  const others = await legendEntries(page).allTextContents();
  expect(others.length).toBeGreaterThan(0);
  await coverage(page).check();
  await expect(legendEntries(page)).toHaveText([...others, ...STATUS_NAMES]);
  await coverage(page).uncheck();
  await expect(legendEntries(page)).toHaveText(others);
});

test('the legend also explains a status that no parcel of the client has', async ({ page }) => {
  await openMap(page);
  await parcels(page).uncheck();
  await coverage(page).check();
  await client(page, 'RO900000008').click();
  await expectRows(page, ['029', '030']);
  await expect(
    table(page).getByRole('cell', { name: 'Necesită atenție', exact: true }),
  ).toHaveCount(0);
  await expect(legendEntries(page)).toHaveText(['Blocuri fizice', ...STATUS_NAMES]);
});

test('the legend with every entry is completely visible and covers no other label', async ({
  page,
}) => {
  // Every crop and a parcel without one: more entries than the demo data has.
  await openMapWith(page, ({ crops, parcels: all }) => ({
    crops: CROP_TYPES.flatMap((type, index) => {
      const crop = crops.find(({ parcelId }) => parcelId === all[index]?.id);
      return crop ? [{ ...crop, type }] : [];
    }),
  }));
  await coverage(page).check();
  // The blocks, the crops, "no crop" and the statuses.
  await expect(legendEntries(page)).toHaveCount(1 + CROP_TYPES.length + 1 + STATUS_NAMES.length);
  const inner = await box(legend(page));
  const frame = await box(map(page));
  expect(inner.x).toBeGreaterThanOrEqual(frame.x);
  expect(inner.y).toBeGreaterThanOrEqual(frame.y);
  expect(inner.x + inner.width).toBeLessThanOrEqual(frame.x + frame.width);
  expect(inner.y + inner.height).toBeLessThanOrEqual(frame.y + frame.height);

  for (const other of [
    page.getByText('Hartă demo', { exact: true }),
    parcelCount(page),
    map(page).locator('.maplibregl-ctrl-group'),
    scale(page),
    map(page).locator('.maplibregl-ctrl-attrib'),
  ]) {
    const { x, y, width, height } = await box(other);
    const apart =
      x >= inner.x + inner.width ||
      inner.x >= x + width ||
      y >= inner.y + inner.height ||
      inner.y >= y + height;
    expect(apart).toBe(true);
  }
});

test('a click on a parcel in the coverage layer selects it', async ({ page }) => {
  await openMap(page);
  await coverage(page).check();
  const areaOf = await fitTo(page, ILFOV_RO);
  const area = await areaOf(parcelGeometry('002'));
  await clickMiddle(page, area);
  await expectSelected(page, '002');
  await expectHighlight(page, area);
});

test('without the parcel layer, a click selects and highlights, and the selection outlives the layer', async ({
  page,
}) => {
  await openMap(page);
  await parcels(page).uncheck();
  await coverage(page).check();
  const areaOf = await fitTo(page, ILFOV_RO);
  const area = await areaOf(parcelGeometry('002'));
  await clickMiddle(page, area);
  await expectSelected(page, '002');
  await expectHighlight(page, area);

  await coverage(page).uncheck();
  await expect(legendEntries(page)).toHaveText(['Blocuri fizice']);
  await expectSelected(page, '002');
});

test("a farmer sees the coverage of the farmer's own parcels only", async ({ page }) => {
  await openMap(page);
  await switchAccount(page, 'user-farmer');
  await coverage(page).check();
  await expectRows(page, ['019', '020', '024', '025']);
  await expectCoverage(page, '019', 'insured');
  await expectCoverage(page, '020', 'uninsured');
  await expectCoverage(page, '024', 'uninsured');
  await expectCoverage(page, '025', 'attention');

  // Parcels of a company in the same block: only the block is drawn there.
  await selectRow(page, '019');
  for (const number of ['017', '018']) await expectColour(page, number, [BLOCK_STYLE], '019');
});
