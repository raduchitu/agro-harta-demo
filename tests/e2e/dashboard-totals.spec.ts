/** Story 5.1: the totals, charts, recent imports and links of the dashboard. */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { generateSeed } from '@/data/generateSeed';
import type { DemoData } from '@/domain/types';
import { areaHa } from '@/gis/area';
import { today } from '@/lib/dates';
import { formatDateTime, formatHectares, parseDecimal } from '@/lib/format';
import common from '@/lib/locale.ro';
import { parcelStyle } from '@/map/layers/cropStyle';
import { coverageStyle } from '@/map/layers/insurance';
import { STORAGE_KEY, STORE_VERSION } from '@/store/createAppStore';
import { summarizeParcel } from '@/store/parcelSummary';
import { scopeData } from '@/store/scope';
import { addCompany, NEW_COMPANY } from './support/apiaCode';
import { openScreen } from './support/clients';
import {
  client,
  map,
  openMap,
  parcelGeometry,
  parcelSummary,
  stubTiles,
  switchAccount,
  tableRow,
} from './support/map';

const TODAY = today();
const THIS_YEAR = TODAY.slice(0, 4);
const DAY_MS = 24 * 60 * 60 * 1000;
/** Calendar days are counted in UTC, so a change of the clock cannot skip one. */
const NEXT_YEAR = new Date(Date.parse(TODAY) + 365 * DAY_MS).toISOString().slice(0, 10);
/** The application seeds its data with today's date. */
const SEED = generateSeed({ referenceDate: TODAY });
const HOLDING = 'Agro Group Câmpia (demo)';
const COMPANY = 'Agro Farm SRL (demo)';
const USERS = ['user-admin', 'user-company', 'user-farmer'] as const;
/** The dashboard shows rounded hectares, so a difference can be off by one hundredth. */
const DASHBOARD_TOLERANCE_HA = 0.011;
/** In the demo data, parcel 002 of the administrator has no policy. */
const UNINSURED_PARCEL = '002';
const UNINSURED_HA = 32.71;
/** In the demo data, parcel 016 of the company user grows wheat this year. */
const WHEAT_PARCEL = '016';
/** Any demo parcel; a test removes its crops. */
const NO_CROP_PARCEL = '001';

const CROP_CHART = 'Suprafață pe cultura curentă';
const STATUS_CHART = 'Suprafață pe starea asigurării';
const NO_PARCELS = 'Nu există parcele pentru grafice.';
const NO_IMPORTS = 'Nu există importuri.';
const fileOf = (code: string, suffix = '') => `parcele_${code}${suffix}_demo.zip`;

const totals = (page: Page) =>
  page.getByRole('main').getByRole('list', { name: 'Totaluri', exact: true });
const chart = (page: Page, name: string) =>
  page.getByRole('main').getByRole('list', { name, exact: true });
const importList = (page: Page) =>
  page.getByRole('main').getByRole('list', { name: 'Importuri recente', exact: true });
const importLinks = (page: Page) => importList(page).getByRole('link');
const importHeading = (page: Page) =>
  page.getByRole('main').getByRole('heading', { name: 'Importuri recente', exact: true });

/** Each item of the list as its texts: `Grâu | 123,45 ha`. The bar of a chart has no text. */
const itemTexts = (list: Locator) =>
  list.getByRole('listitem').evaluateAll((items) =>
    items.map((item) =>
      [...item.querySelectorAll(':scope > span')]
        .map(({ textContent }) => textContent)
        .filter((text) => text !== '')
        .join(' | '),
    ),
  );

/** The colour of each bar, as the browser computes it: `rgb(22, 163, 74)`. */
const barColours = (list: Locator) =>
  list
    .getByRole('listitem')
    .evaluateAll((items) =>
      items.map((item) =>
        getComputedStyle(
          item.querySelector('[aria-hidden="true"] > span') ?? item,
        ).getPropertyValue('background-color'),
      ),
    );

function rgb(hex: string): string {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16),
  );
  return `rgb(${String(red)}, ${String(green)}, ${String(blue)})`;
}

/** The hectares of each chart group, by label. */
async function chartHectares(page: Page, name: string): Promise<Map<string, number>> {
  const texts = await itemTexts(chart(page, name));
  return new Map(
    texts.map((text) => {
      const [label = '', value = ''] = text.split(' | ');
      return [label, parseDecimal(value.replace(' ha', '')) ?? Number.NaN];
    }),
  );
}

async function openDashboard(page: Page) {
  await openScreen(page, 'Panou general');
  await expect(page.getByRole('heading', { name: 'Panou general', level: 1 })).toBeVisible();
}

async function chooseClientAndOpenDashboard(page: Page, name: string) {
  await openScreen(page, 'Hartă');
  await client(page, name).click();
  await expect(client(page, name)).toHaveAttribute('aria-current', 'true');
  await openDashboard(page);
}

/** Holdings, companies, farmers, parcels and hectares; a farmer sees no holding or company. */
const totalsOf = (counts: (number | null)[], hectares: string) =>
  [
    ['Holdinguri', counts[0]],
    ['Companii', counts[1]],
    ['Fermieri', counts[2]],
    ['Parcele', counts[3]],
  ]
    .filter(([, value]) => value !== null)
    .map(([label, value]) => `${String(label)} | ${String(value)}`)
    .concat(`Suprafață totală | ${hectares} ha`);

async function expectTotals(page: Page, counts: (number | null)[], hectares: string) {
  await expect.poll(() => itemTexts(totals(page))).toEqual(totalsOf(counts, hectares));
}

/** Stores changed demo data before the application loads, then opens the dashboard. */
async function openDashboardWith(
  page: Page,
  currentUserId: string,
  change: (data: DemoData) => Partial<DemoData>,
) {
  const data: DemoData = { ...SEED, ...change(SEED) };
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
    STORAGE_KEY,
    JSON.stringify({ state: { data, currentUserId }, version: STORE_VERSION }),
  ] as const);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Panou general', level: 1 })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
});

test.describe('totals', () => {
  test('the administrator sees every client and parcel', async ({ page }) => {
    await page.goto('/');
    await expectTotals(page, [2, 4, 3, 40], '1.294,71');
  });

  test('a chosen holding counts itself, its companies and their parcels', async ({ page }) => {
    await openMap(page);
    await chooseClientAndOpenDashboard(page, HOLDING);
    await expectTotals(page, [1, 2, 0, 16], '501,90');
  });

  test('a new client without parcels counts 1, with no charts and no imports', async ({ page }) => {
    await page.goto('/');
    await openScreen(page, 'Clienți');
    await addCompany(page);
    await chooseClientAndOpenDashboard(page, NEW_COMPANY);
    await expectTotals(page, [0, 1, 0, 0], '0,00');
    await expect(page.getByText(NO_PARCELS)).toBeVisible();
    await expect(chart(page, CROP_CHART)).toHaveCount(0);
    await expect(chart(page, STATUS_CHART)).toHaveCount(0);
    await expect(page.getByText(NO_IMPORTS)).toBeVisible();
    await expect(importList(page)).toHaveCount(0);
  });

  test('the company user sees its holding, its company and its parcels', async ({ page }) => {
    await page.goto('/');
    await switchAccount(page, 'user-company');
    await expectTotals(page, [1, 1, 0, 10], '278,11');
  });

  test('the farmer sees no holding or company total', async ({ page }) => {
    await page.goto('/');
    await switchAccount(page, 'user-farmer');
    await expectTotals(page, [null, null, 1, 4], '185,77');
  });
});

test.describe('charts', () => {
  test('each group shows its label, its hectares and a bar in its map colour', async ({ page }) => {
    await page.goto('/');
    const user = SEED.users.find(({ id }) => id === 'user-admin');
    if (!user) throw new Error('No administrator');
    const scoped = scopeData(SEED, user);
    const summaries = scoped.parcels.map((parcel) => summarizeParcel(parcel, scoped, TODAY));
    const sumOf = (matches: (summary: (typeof summaries)[number]) => boolean) =>
      formatHectares(summaries.filter(matches).reduce((sum, { areaHa: ha }) => sum + ha, 0));

    // Every demo parcel has a crop, so there is no "Fără cultură" group.
    const crops = [
      'wheat',
      'corn',
      'sunflower',
      'rapeseed',
      'barley',
      'soybean',
      'alfalfa',
    ] as const;
    await expect
      .poll(() => itemTexts(chart(page, CROP_CHART)))
      .toEqual(
        crops.map(
          (crop) => `${common.crop[crop]} | ${sumOf((summary) => summary.crop === crop)} ha`,
        ),
      );
    expect(await barColours(chart(page, CROP_CHART))).toEqual(
      crops.map((crop) => rgb(parcelStyle(crop).fill)),
    );

    const statuses = ['insured', 'attention', 'uninsured'] as const;
    await expect
      .poll(() => itemTexts(chart(page, STATUS_CHART)))
      .toEqual(
        statuses.map(
          (status) =>
            `${common.coverage[status]} | ${sumOf((summary) => summary.status === status)} ha`,
        ),
      );
    expect(await barColours(chart(page, STATUS_CHART))).toEqual(
      statuses.map((status) => rgb(coverageStyle(status).fill)),
    );
  });

  test('parcels without a crop form the last group, in the no-crop map colour', async ({
    page,
  }) => {
    const parcel = SEED.parcels.find(({ number }) => number === NO_CROP_PARCEL);
    if (!parcel) throw new Error(`No parcel ${NO_CROP_PARCEL}`);
    await openDashboardWith(page, 'user-admin', ({ crops }) => ({
      crops: crops.filter(({ parcelId }) => parcelId !== parcel.id),
    }));
    const noCropHa = formatHectares(areaHa(parcelGeometry(NO_CROP_PARCEL)));
    await expect
      .poll(async () => (await itemTexts(chart(page, CROP_CHART))).at(-1))
      .toBe(`Fără cultură | ${noCropHa} ha`);
    expect((await barColours(chart(page, CROP_CHART))).at(-1)).toBe(
      rgb(parcelStyle(undefined).fill),
    );
  });

  test('a new current crop moves the hectares of the parcel to its group', async ({ page }) => {
    await openMap(page);
    await switchAccount(page, 'user-company');
    await openDashboard(page);
    const before = await chartHectares(page, CROP_CHART);

    await openScreen(page, 'Hartă');
    await tableRow(page, WHEAT_PARCEL).getByRole('button').click();
    await expect(parcelSummary(page).first()).toHaveText(WHEAT_PARCEL);
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Culturi', exact: true }).click();
    const crops = main.getByRole('tabpanel', { name: 'Culturi', exact: true });
    await crops
      .getByRole('button', {
        name: `Modifică: Grâu, ${THIS_YEAR}, Cultură principală`,
        exact: true,
      })
      .click();
    await crops.getByLabel('Cultură', { exact: true }).selectOption('corn');
    await crops.getByRole('button', { name: 'Salvează', exact: true }).click();
    await expect(crops.getByRole('button', { name: 'Salvează', exact: true })).toHaveCount(0);

    await openDashboard(page);
    const after = await chartHectares(page, CROP_CHART);
    const parcelHa = areaHa(parcelGeometry(WHEAT_PARCEL));
    const change = (label: string) => (after.get(label) ?? 0) - (before.get(label) ?? 0);
    expect(Math.abs(change('Grâu') + parcelHa)).toBeLessThan(DASHBOARD_TOLERANCE_HA);
    expect(Math.abs(change('Porumb') - parcelHa)).toBeLessThan(DASHBOARD_TOLERANCE_HA);
  });

  test('a policy for an uninsured parcel moves its hectares to insured', async ({ page }) => {
    await openMap(page);
    await openDashboard(page);
    const before = await chartHectares(page, STATUS_CHART);

    await openScreen(page, 'Hartă');
    await tableRow(page, UNINSURED_PARCEL).getByRole('button').click();
    await expect(parcelSummary(page).first()).toHaveText(UNINSURED_PARCEL);
    const main = page.getByRole('main');
    await main.getByRole('tab', { name: 'Asigurare', exact: true }).click();
    const tab = main.getByRole('tabpanel', { name: 'Asigurare', exact: true });
    const field = (name: string) => tab.getByLabel(name, { exact: true });
    await tab.getByRole('button', { name: 'Adaugă', exact: true }).click();
    await field('Număr poliță').fill('TEST-1');
    await field('Asigurător').fill('Asigurător test');
    await field('Produs').fill('Produs test');
    await field('Suprafață asigurată (ha)').fill(formatHectares(UNINSURED_HA));
    await field('Cultură asigurată').selectOption('Porumb');
    await field('Sumă asigurată (RON)').fill('150.000,50');
    await field('Data de început').fill(TODAY);
    await field('Data de sfârșit').fill(NEXT_YEAR);
    await tab.getByRole('button', { name: 'Salvează', exact: true }).click();
    await expect(tab.getByRole('button', { name: 'Salvează', exact: true })).toHaveCount(0);

    await openDashboard(page);
    const after = await chartHectares(page, STATUS_CHART);
    const change = (label: string) => (after.get(label) ?? 0) - (before.get(label) ?? 0);
    expect(Math.abs(change('Asigurată') - UNINSURED_HA)).toBeLessThan(DASHBOARD_TOLERANCE_HA);
    expect(Math.abs(change('Neasigurată') + UNINSURED_HA)).toBeLessThan(DASHBOARD_TOLERANCE_HA);
    expect(Math.abs(change('Necesită atenție'))).toBeLessThan(DASHBOARD_TOLERANCE_HA);
  });
});

test.describe('links', () => {
  for (const userId of USERS) {
    test(`${userId} opens the map and the clients, and sees no placeholder`, async ({ page }) => {
      await page.goto('/');
      await switchAccount(page, userId);
      await expect(page.getByText('Ceilalți indicatori nu sunt încă disponibili')).toHaveCount(0);
      await expect(page.getByText('Planificat pentru faza 5')).toHaveCount(0);

      await page.getByRole('link', { name: 'Deschide harta', exact: true }).click();
      await expect(map(page)).toHaveAttribute('data-ready', 'true');
      await expect(page).toHaveURL(/\/harta$/);

      await openDashboard(page);
      await page.getByRole('link', { name: 'Deschide clienții', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'Clienți', level: 1 })).toBeVisible();
      await expect(page).toHaveURL(/\/clienti$/);
    });
  }
});

test.describe('recent imports', () => {
  test('the administrator sees the five newest, newest first', async ({ page }) => {
    await page.goto('/');
    await expect(importLinks(page)).toHaveCount(5);
    const newest = SEED.imports.find(({ id }) => id === 'import-ro-08');
    if (!newest) throw new Error('No import of RO900000008');
    await expect(importLinks(page).first()).toHaveText(
      `${fileOf('RO900000008')}Vasile Dumitru (demo), ${formatDateTime(newest.importedAt)}`,
    );
    await expect(importLinks(page).last()).toContainText(fileOf('RO900000004'));
  });

  test('a chosen company shows its two imports only', async ({ page }) => {
    await openMap(page);
    await chooseClientAndOpenDashboard(page, COMPANY);
    await expect(importLinks(page)).toHaveCount(2);
    await expect(importLinks(page).first()).toContainText(fileOf('RO900000001', '_2'));
    await expect(importLinks(page).last()).toContainText(fileOf('RO900000001'));
  });

  test('a click on an import opens the import screen with its history', async ({ page }) => {
    await page.goto('/');
    await importLinks(page).first().click();
    await expect(page).toHaveURL(/\/import$/);
    await expect(page.getByRole('region', { name: 'Istoricul importurilor' })).toBeVisible();
  });

  test('the company user sees its two imports only', async ({ page }) => {
    await page.goto('/');
    await switchAccount(page, 'user-company');
    await expect(importLinks(page)).toHaveCount(2);
    await expect(importLinks(page).first()).toContainText(fileOf('RO900000001', '_2'));
    await expect(importLinks(page).last()).toContainText(fileOf('RO900000001'));
  });

  test('the farmer sees no import list', async ({ page }) => {
    await page.goto('/');
    await switchAccount(page, 'user-farmer');
    await expectTotals(page, [null, null, 1, 4], '185,77');
    await expect(importHeading(page)).toHaveCount(0);
    await expect(importList(page)).toHaveCount(0);
    await expect(page.getByText(NO_IMPORTS)).toHaveCount(0);
  });

  test('a company user without the import permission sees no import list', async ({ page }) => {
    await openDashboardWith(page, 'user-company', ({ users }) => ({
      users: users.map((user) => ({
        ...user,
        permissions: user.permissions.filter((permission) => permission !== 'shp.import'),
      })),
    }));
    await expectTotals(page, [1, 1, 0, 10], '278,11');
    await expect(importHeading(page)).toHaveCount(0);
    await expect(importList(page)).toHaveCount(0);
    await expect(page.getByText(NO_IMPORTS)).toHaveCount(0);
  });
});
