import { expect, test, type Locator, type Page } from '@playwright/test';
import type { DemoData, Parcel } from '@/domain/types';
import { STORAGE_KEY, STORE_VERSION } from '@/store/createAppStore';
import { openMap, panel, SEED, stubTiles, switchAccount, tableRow } from './support/map';

const TABS = ['General', 'Culturi', 'Tratamente', 'Observații', 'Modificări contur', 'Asigurare'];
const SUMMARY_001 = [
  'Număr: 001',
  'Proprietar: Maria Ionescu (demo)',
  'Cod APIA (RO): RO900000007',
  'Suprafață: 30,90 ha',
  'Cultură: Porumb',
  'Asigurare: Asigurată',
];
const ATTRIBUTES_001 = [
  'NR_PARC: 001',
  'COD_RO: RO900000007',
  'BLOC_FIZ: IF-0001',
  'JUDET: Ilfov',
  'LOCALIT: Moara Vlăsiei',
  'SUPRAF_HA: 30,9',
];

const rightPanel = (page: Page) => panel(page, 'Detalii');
const detailsScreen = (page: Page) => page.getByRole('main');
const tab = (place: Locator, name: string) => place.getByRole('tab', { name, exact: true });
const selectRow = (page: Page, number: string) =>
  tableRow(page, number).getByRole('button').click();

async function openDetailsScreen(page: Page) {
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  await nav.getByRole('link', { name: 'Detalii parcelă', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Detalii parcelă', level: 1 })).toBeVisible();
}

/** Only this tab is open. The others stay mounted, so their panels must be hidden. */
async function expectOpenTab(place: Locator, name: string) {
  await expect(place.getByRole('tab', { selected: true })).toHaveText([name]);
  await expect(place.getByRole('tabpanel')).toHaveCount(1);
  await expect(place.getByRole('tabpanel', { name, exact: true })).toHaveCount(1);
}

/** The visible names and values under a heading, as `name: value`, from top to bottom. */
async function expectValues(place: Locator, title: string, expected: string[]) {
  const section = place
    .getByRole('tabpanel', { name: 'General' })
    .locator('section')
    .filter({ has: place.page().getByRole('heading', { name: title, exact: true }) });
  await expect(async () => {
    const names = await section.getByRole('term').allTextContents();
    const values = await section.getByRole('definition').allTextContents();
    expect(values).toHaveLength(names.length);
    expect(names.map((name, index) => `${name}: ${values[index] ?? ''}`)).toEqual(expected);
  }).toPass({ timeout: 5000 });
}

async function expectParcel001(place: Locator) {
  await expect(place.getByRole('tab')).toHaveText(TABS);
  await expectOpenTab(place, 'General');
  await expectValues(place, 'Parcelă', SUMMARY_001);
  await expectValues(place, 'Atribute importate', ATTRIBUTES_001);
}

/** Puts parcel 001 with these attributes in the stored state, then loads the map. */
async function openMapWithAttributes(page: Page, attributes: Parcel['originalAttributes']) {
  const data: DemoData = {
    ...SEED,
    parcels: SEED.parcels.map((parcel) =>
      parcel.number === '001' ? { ...parcel, originalAttributes: attributes } : parcel,
    ),
  };
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
    STORAGE_KEY,
    JSON.stringify({ state: { data, currentUserId: 'user-admin' }, version: STORE_VERSION }),
  ] as const);
  await openMap(page);
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
  await openMap(page);
});

test('the right panel shows six tabs, the summary and the imported attributes', async ({
  page,
}) => {
  await selectRow(page, '001');
  await expectParcel001(rightPanel(page));
});

test('each of the six tabs opens in the right panel', async ({ page }) => {
  await selectRow(page, '001');
  for (const name of TABS.toReversed()) {
    await tab(rightPanel(page), name).click();
    await expectOpenTab(rightPanel(page), name);
  }
});

test('the details screen shows the same tabs and values as the right panel', async ({ page }) => {
  await selectRow(page, '001');
  await openDetailsScreen(page);
  await expectParcel001(detailsScreen(page));
});

test('imported numbers and yes or no values appear in the Romanian style', async ({ page }) => {
  await openMapWithAttributes(page, {
    AN: 2026,
    VALOARE: 12345.678,
    // More decimals than the three that Intl.NumberFormat keeps by default.
    PRECIS: 0.1234567,
    IRIGAT: true,
    ECOLOGIC: false,
  });
  await selectRow(page, '001');
  await expectValues(rightPanel(page), 'Atribute importate', [
    'AN: 2026',
    'VALOARE: 12345,678',
    'PRECIS: 0,1234567',
    'IRIGAT: Da',
    'ECOLOGIC: Nu',
  ]);
});

test('an empty imported attribute keeps its name and shows a dash', async ({ page }) => {
  await openMapWithAttributes(page, { FARA_VALOARE: null, TEXT_GOL: '', ZERO: 0 });
  await selectRow(page, '001');
  await expectValues(rightPanel(page), 'Atribute importate', [
    'FARA_VALOARE: –',
    'TEXT_GOL: –',
    'ZERO: 0',
  ]);
});

test('another parcel opens the general tab', async ({ page }) => {
  await selectRow(page, '001');
  await tab(rightPanel(page), 'Culturi').click();
  await expectOpenTab(rightPanel(page), 'Culturi');
  await selectRow(page, '003');
  await expectOpenTab(rightPanel(page), 'General');
  await expect(rightPanel(page).getByRole('definition').first()).toHaveText('003');
});

test('a second click on the row of the same parcel keeps the open tab', async ({ page }) => {
  await selectRow(page, '001');
  await tab(rightPanel(page), 'Culturi').click();
  await selectRow(page, '001');
  await expectOpenTab(rightPanel(page), 'Culturi');
});

test("the details screen hides another client's parcel after an account switch", async ({
  page,
}) => {
  await selectRow(page, '001');
  await openDetailsScreen(page);
  await expectParcel001(detailsScreen(page));
  await switchAccount(page, 'user-farmer');
  await expect(detailsScreen(page)).toContainText('Nicio parcelă selectată');
  await expect(detailsScreen(page).getByRole('tab')).toHaveCount(0);
  for (const text of ['Maria Ionescu', 'RO900000007', 'IF-0001', 'Moara Vlăsiei']) {
    await expect(detailsScreen(page)).not.toContainText(text);
  }
});
