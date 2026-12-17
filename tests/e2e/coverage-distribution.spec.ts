/** Story 5.6: the coverage map and the distribution charts of the insurance screen. */
import { expect, test, type Page } from '@playwright/test';
import { generateSeed } from '@/data/generateSeed';
import type { DemoData } from '@/domain/types';
import { today } from '@/lib/dates';
import { currentCrop } from '@/domain/parcel';
import { formatHectares } from '@/lib/format';
import { boundsOf } from '@/map/bounds';
import { coverageStyle } from '@/map/layers/insurance';
import { summarizeParcel } from '@/store/parcelSummary';
import { scopeData } from '@/store/scope';
import { openMapWith } from './support/boundary';
import { openScreen } from './support/clients';
import {
  bar,
  barText,
  barTexts,
  chart,
  coverageLegend,
  coverageMap,
  drawnOnCoverageMap,
  expectInView,
  expectNotFitted,
  fittedView,
  generalNumber,
  geometriesOf,
  ownerGeometries,
  rgb,
  segmentColours,
} from './support/coverageMap';
import { emptyState, filter, insuranceRows, openInsurance } from './support/insurance';
import {
  box,
  client,
  map,
  openMap,
  parcelGeometry,
  parcels,
  SEED,
  settledMapImage,
  stubTiles,
  switchAccount,
  TILES,
  tableFilter,
} from './support/map';

const TODAY = today();
const COMPANY = 'Agro Farm SRL (demo)';
const FARMER = 'Ion Popescu (demo)';
const ALL_PARCELS = SEED.parcels.map(({ geometryOriginal }) => geometryOriginal);
const ILFOV_PARCELS = ['001', '002', '003', '004', '005'];
/** Any demo parcel; a test removes its crops. */
const NO_CROP_PARCEL = '001';
const STATUS_NAMES = ['Asigurată', 'Neasigurată', 'Necesită atenție'];
const GREEN = rgb(coverageStyle('insured').fill);
const RED = rgb(coverageStyle('uninsured').fill);

function admin({ users }: DemoData) {
  const user = users.find(({ id }) => id === 'user-admin');
  if (!user) throw new Error('No administrator');
  return user;
}

/** Enough to show the fills of the Ilfov parcels, from the view of all parcels. */
const WHEEL_STEPS = 2;
const WHEEL_DELTA = 300;

const coverage = (page: Page) => page.getByRole('checkbox', { name: 'Asigurări' });

/** The client and the parcel filters as the insurance screen shows them. */
async function filterValues(page: Page) {
  return Promise.all(
    ['Holding', 'Companie', 'Fermier', 'Județ', 'Cultură', 'Asigurare', 'Asigurător'].map(
      async (name) => {
        const list = filter(page, name);
        return (await list.count()) === 0 ? null : list.inputValue();
      },
    ),
  );
}

/** Opens the insurance screen and waits for its map. */
async function openCoverageMap(page: Page) {
  await openInsurance(page);
  await expect(coverageMap(page)).toHaveAttribute('data-ready', 'true');
}

/** Clicks the middle of a parcel on a coverage map that is fitted to these parcels. */
async function clickParcel(page: Page, number: string, fittedTo: string[]) {
  const view = await fittedView(page, geometriesOf(fittedTo));
  const { left, top, right, bottom } = view([parcelGeometry(number)]);
  await page.mouse.click((left + right) / 2, (top + bottom) / 2);
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
});

test.describe('the coverage map', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('without a filter shows the 40 parcels in their colours, the legend and "Hartă demo"', async ({
    page,
  }) => {
    await openCoverageMap(page);
    await expectInView(page, ALL_PARCELS);
    expect((await drawnOnCoverageMap(page)).background).toBe(TILES.satellite.colour);
    // At this scale a parcel is a few pixels of outline. The wheel zooms in on the Ilfov parcels,
    // which have all three statuses, without a click.
    const ilfov = (await fittedView(page, ALL_PARCELS))(geometriesOf(ILFOV_PARCELS));
    await page.mouse.move((ilfov.left + ilfov.right) / 2, (ilfov.top + ilfov.bottom) / 2);
    for (let step = 0; step < WHEEL_STEPS; step += 1) await page.mouse.wheel(0, -WHEEL_DELTA);
    await expect
      .poll(async () => (await drawnOnCoverageMap(page)).statuses)
      .toEqual(['insured', 'uninsured', 'attention']);
    await expect(insuranceRows(page)).toHaveCount(40);
    await expect(coverageLegend(page).getByRole('listitem')).toHaveText(STATUS_NAMES);
    const demo = page.getByText('Hartă demo', { exact: true });
    await expect(demo).toBeVisible();
    // The label lies on the map.
    const label = await box(demo);
    const frame = await box(coverageMap(page));
    expect(label.y).toBeGreaterThanOrEqual(frame.y);
    expect(label.y + label.height).toBeLessThanOrEqual(frame.y + frame.height);
    // Satellite only: no base map choice.
    await expect(page.getByRole('main').getByRole('radio')).toHaveCount(0);
  });

  test('county Ilfov shows only its 5 parcels, in view', async ({ page }) => {
    await openCoverageMap(page);
    await expectInView(page, ALL_PARCELS);
    await filter(page, 'Județ').selectOption('Ilfov');
    await expect(insuranceRows(page)).toHaveCount(5);
    await expectInView(page, geometriesOf(ILFOV_PARCELS));
  });

  test('the map fits again at each filter change, also with the same parcels', async ({ page }) => {
    await openCoverageMap(page);
    await expectInView(page, ALL_PARCELS);
    const zoomIn = coverageMap(page).getByRole('button', { name: 'Zoom in' });

    await zoomIn.click();
    await expectNotFitted(page, ALL_PARCELS);
    await filter(page, 'Asigurare').selectOption('Asigurate');
    await expect(insuranceRows(page)).toHaveCount(27);
    const insuredNumbers = await insuranceRows(page).getByRole('button').allTextContents();
    await expectInView(page, geometriesOf(insuredNumbers));

    await zoomIn.click();
    await expectNotFitted(page, geometriesOf(insuredNumbers));
    await filter(page, 'Asigurare').selectOption('Asigurate și neasigurate');
    await expect(insuranceRows(page)).toHaveCount(40);
    await expectInView(page, ALL_PARCELS);

    // Maria Ionescu owns exactly the parcels of Ilfov: choosing her keeps the rows and the bounds.
    const ilfov = geometriesOf(ILFOV_PARCELS);
    expect(boundsOf(ownerGeometries('farmer', 'farmer-02'))).toEqual(boundsOf(ilfov));
    await filter(page, 'Județ').selectOption('Ilfov');
    await expectInView(page, ilfov);
    await zoomIn.click();
    await expectNotFitted(page, ilfov);
    await filter(page, 'Fermier').selectOption('Maria Ionescu (demo)');
    await expect(insuranceRows(page)).toHaveCount(5);
    await expectInView(page, ilfov);
  });

  test('a click on parcel 001 opens "Asigurare" of parcel 001', async ({ page }) => {
    await openCoverageMap(page);
    await filter(page, 'Județ').selectOption('Ilfov');
    await expectInView(page, geometriesOf(ILFOV_PARCELS));
    await clickParcel(page, '001', ILFOV_PARCELS);
    await expect(page).toHaveURL(/\/parcela$/);
    const main = page.getByRole('main');
    await expect(main.getByRole('tab', { selected: true })).toHaveText(['Asigurare']);
    await main.getByRole('tab', { name: 'General', exact: true }).click();
    await expect(generalNumber(page)).toHaveText('001');
  });

  test('a click outside a parcel keeps the screen, the filters and the rows', async ({ page }) => {
    await openCoverageMap(page);
    await filter(page, 'Județ').selectOption('Ilfov');
    await expectInView(page, geometriesOf(ILFOV_PARCELS));
    const before = await filterValues(page);
    // In the padding of the fit, where no parcel lies.
    const { x, y, height } = await box(coverageMap(page));
    await page.mouse.click(x + 20, y + height / 2);
    await expect(page).toHaveURL(/\/asigurari$/);
    expect(await filterValues(page)).toEqual(before);
    await expect(insuranceRows(page)).toHaveCount(5);
  });

  test('the map screen keeps its coverage layer for every parcel of the client choice', async ({
    page,
  }) => {
    await openMap(page);
    await coverage(page).check();
    await expect(parcels(page)).toBeChecked();
    const before = await settledMapImage(page);

    await openCoverageMap(page);
    await filter(page, 'Județ').selectOption('Ilfov');
    await expect(insuranceRows(page)).toHaveCount(5);
    await openScreen(page, 'Hartă');
    await expect(map(page)).toHaveAttribute('data-ready', 'true');
    // The shared filter narrows the table there, not the coverage layer.
    await expect(tableFilter(page, 'Județ')).toHaveValue('Ilfov');
    await expect(coverage(page)).toBeChecked();
    expect(await settledMapImage(page)).toBe(before);
  });
});

test.describe('the distribution', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('without a filter: 7 client bars and 7 crop bars, largest first', async ({ page }) => {
    await openInsurance(page);
    const clients = await barTexts(page, 'client');
    expect(clients).toHaveLength(7);
    expect(clients[0]).toBe(barText(COMPANY, '185,10', '93,01'));
    expect(clients.at(-1)).toBe(barText('Vasile Dumitru (demo)', '18,41', '18,67'));
    for (const holding of SEED.holdings) {
      expect(clients.some((text) => text.startsWith(`${holding.name} |`))).toBe(false);
    }
    const crops = await barTexts(page, 'cultura curentă');
    expect(crops).toHaveLength(7);
    expect(crops[0]).toBe(barText('Grâu', '246,96', '32,57'));
    expect(crops.at(-1)).toBe(barText('Floarea-soarelui', '69,88', '18,68'));
    // Each bar sets a filter.
    await expect(chart(page, 'client').getByRole('button')).toHaveCount(7);
    await expect(chart(page, 'cultura curentă').getByRole('button')).toHaveCount(7);
  });

  test('a click on the bar of Agro Farm chooses it as the client tree does', async ({ page }) => {
    await openInsurance(page);
    await bar(page, 'client', COMPANY).click();
    await expect(insuranceRows(page)).toHaveCount(10);
    await expect(filter(page, 'Companie')).toHaveValue('company-01');
    expect(await barTexts(page, 'client')).toEqual([barText(COMPANY, '185,10', '93,01')]);
    await expectInView(page, ownerGeometries('company', 'company-01'));

    await openScreen(page, 'Hartă');
    await expect(client(page, COMPANY)).toHaveAttribute('aria-current', 'true');
  });

  test('each bar shows its insured part in green, then its uninsured part in red', async ({
    page,
  }) => {
    await openInsurance(page);
    expect(await segmentColours(page, 'client', COMPANY)).toEqual([GREEN, RED]);

    await bar(page, 'client', COMPANY).click();
    await expect(insuranceRows(page)).toHaveCount(10);
    // Rapiță of Agro Farm is not insured at all: no green part.
    expect(await barTexts(page, 'cultura curentă')).toContain(barText('Rapiță', '0,00', '64,67'));
    expect(await segmentColours(page, 'cultura curentă', 'Rapiță')).toEqual([RED]);
  });

  test('a crop bar keeps the other filters', async ({ page }) => {
    const seed = generateSeed({ referenceDate: TODAY });
    const expected = seed.parcels.filter(
      ({ id, county }) => county === 'Călărași' && currentCrop(seed.crops, id)?.type === 'alfalfa',
    );
    expect(expected.length).toBeGreaterThan(0);
    await openInsurance(page);
    await filter(page, 'Județ').selectOption('Călărași');
    await bar(page, 'cultura curentă', 'Lucernă').click();
    await expect(filter(page, 'Cultură').locator('option:checked')).toHaveText('Lucernă');
    await expect(filter(page, 'Județ')).toHaveValue('Călărași');
    await expect(insuranceRows(page)).toHaveCount(expected.length);
  });

  test('with an APIA code chosen in the tree, its owner has the one bar, and a click chooses it', async ({
    page,
  }) => {
    await openScreen(page, 'Hartă');
    await client(page, 'RO900000001').click();
    await expect(client(page, 'RO900000001')).toHaveAttribute('aria-current', 'true');
    await openInsurance(page);
    expect(await barTexts(page, 'client')).toEqual([barText(COMPANY, '185,10', '93,01')]);
    await bar(page, 'client', COMPANY).click();
    await expect(filter(page, 'Companie').locator('option:checked')).toHaveText(COMPANY);

    await openScreen(page, 'Hartă');
    await expect(client(page, COMPANY)).toHaveAttribute('aria-current', 'true');
    await expect(client(page, 'RO900000001')).not.toHaveAttribute('aria-current', 'true');
  });

  test('a click on the bar of Grâu sets the crop filter, also of the parcel table', async ({
    page,
  }) => {
    await openInsurance(page);
    await bar(page, 'cultura curentă', 'Grâu').click();
    await expect(filter(page, 'Cultură').locator('option:checked')).toHaveText('Grâu');
    await expect(insuranceRows(page)).toHaveCount(8);
    expect(await barTexts(page, 'cultura curentă')).toEqual([barText('Grâu', '246,96', '32,57')]);

    await openScreen(page, 'Hartă');
    await expect(tableFilter(page, 'Cultură').locator('option:checked')).toHaveText('Grâu');
  });

  test('the keyboard chooses the bar of Grâu', async ({ page }) => {
    await openInsurance(page);
    // The Grâu bar follows the last client bar.
    await chart(page, 'client').getByRole('button').last().focus();
    await page.keyboard.press('Tab');
    await expect(bar(page, 'cultura curentă', 'Grâu')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(filter(page, 'Cultură').locator('option:checked')).toHaveText('Grâu');
  });

  test('no match shows the empty state only: no map, no chart', async ({ page }) => {
    await openInsurance(page);
    await filter(page, 'Companie').selectOption('Terra Dobrogea SRL (demo)');
    await filter(page, 'Județ').selectOption('Ilfov');
    await expect(emptyState(page)).toBeVisible();
    await expect(coverageMap(page)).toHaveCount(0);
    await expect(coverageLegend(page)).toHaveCount(0);
    await expect(chart(page, 'client')).toHaveCount(0);
    await expect(chart(page, 'cultura curentă')).toHaveCount(0);
  });

  test('the walk: a company bar, then a parcel of the map, reaches its policy', async ({
    page,
  }) => {
    await openCoverageMap(page);
    await bar(page, 'client', COMPANY).click();
    await expect(insuranceRows(page)).toHaveCount(10);
    const companyNumbers = await insuranceRows(page).getByRole('button').allTextContents();
    await expectInView(page, ownerGeometries('company', 'company-01'));
    const [first] = companyNumbers;
    if (!first) throw new Error('No parcel');
    await clickParcel(page, first, companyNumbers);
    const main = page.getByRole('main');
    await expect(main.getByRole('tab', { selected: true })).toHaveText(['Asigurare']);
    await main.getByRole('tab', { name: 'General', exact: true }).click();
    await expect(generalNumber(page)).toHaveText(first);
  });
});

test('a parcel without a crop forms a last "Fără cultură" bar that sets no filter', async ({
  page,
}) => {
  const parcel = SEED.parcels.find(({ number }) => number === NO_CROP_PARCEL);
  if (!parcel) throw new Error(`No parcel ${NO_CROP_PARCEL}`);
  await openMapWith(page, 'user-admin', ({ crops }) => ({
    crops: crops.filter(({ parcelId }) => parcelId !== parcel.id),
  }));
  await openInsurance(page);
  // Parcel 001 is its only parcel.
  const seed = generateSeed({ referenceDate: TODAY });
  const { areaHa, insuredAreaHa } = summarizeParcel(parcel, scopeData(seed, admin(seed)), TODAY);
  const crops = await barTexts(page, 'cultura curentă');
  expect(crops).toHaveLength(8);
  expect(crops.at(-1)).toBe(
    barText('Fără cultură', formatHectares(insuredAreaHa), formatHectares(areaHa - insuredAreaHa)),
  );
  // Not a button: a click on it changes nothing.
  const noCropBar = chart(page, 'cultura curentă').getByRole('listitem').last();
  await expect(noCropBar.getByRole('button')).toHaveCount(0);
  const before = await filterValues(page);
  await noCropBar.click();
  expect(await filterValues(page)).toEqual(before);
  await expect(insuranceRows(page)).toHaveCount(40);
});

for (const [userId, name, kind, id, insured, uninsured, count] of [
  ['user-company', COMPANY, 'company', 'company-01', '185,10', '93,01', 10],
  ['user-farmer', FARMER, 'farmer', 'farmer-01', '95,12', '90,65', 4],
] as const) {
  test(`${userId} sees one client bar and its ${String(count)} parcels on the map`, async ({
    page,
  }) => {
    await page.goto('/');
    await switchAccount(page, userId);
    await openCoverageMap(page);
    await expect(insuranceRows(page)).toHaveCount(count);
    expect(await barTexts(page, 'client')).toEqual([barText(name, insured, uninsured)]);
    await expectInView(page, ownerGeometries(kind, id));
  });
}
