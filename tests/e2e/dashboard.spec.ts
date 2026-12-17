import { expect, test, type Page } from '@playwright/test';
import { client, map, openMap, parcelCount, stubTiles, switchAccount } from './support/map';

const COMPANY = 'Agro Farm SRL (demo)';
const ALL_PARCELS = ['809,34 ha', '485,37 ha'];

const clearFilter = (page: Page) => page.getByRole('button', { name: 'Șterge filtrul' });
const clientLine = (page: Page) => page.getByText('Client selectat:');

/** Moves with the navigation, because a page reload clears the client filter. */
async function openScreen(page: Page, name: 'Panou general' | 'Hartă') {
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  await nav.getByRole('link', { name, exact: true }).click();
}

async function selectClientAndOpenDashboard(page: Page, name: string) {
  await client(page, name).click();
  await expect(client(page, name)).toHaveAttribute('aria-current', 'true');
  await openScreen(page, 'Panou general');
  // The map screen has a "clear filter" button too, so wait until it is gone.
  await expect(page.getByRole('heading', { name: 'Panou general' })).toBeVisible();
}

/** The insured area, then the uninsured area, each in one group with its label. */
async function expectFigures(page: Page, [insured, uninsured]: string[]) {
  const main = page.getByRole('main');
  await expect(main.getByRole('term')).toHaveText(['Suprafață asigurată', 'Suprafață neasigurată']);
  await expect(main.getByRole('definition')).toHaveText([insured ?? '', uninsured ?? '']);
}

async function expectNoFilter(page: Page) {
  await expect(clientLine(page)).toHaveCount(0);
  await expect(clearFilter(page)).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
});

test('the dashboard shows the figures of each account without a reload', async ({ page }) => {
  await page.goto('/');
  await expectFigures(page, ALL_PARCELS);
  await expectNoFilter(page);
  // Story 5.1 replaced the placeholder (E05-REQ-14).
  await expect(page.getByText('Ceilalți indicatori nu sunt încă disponibili')).toHaveCount(0);
  await expect(page.getByText('Planificat pentru faza 5')).toHaveCount(0);

  await switchAccount(page, 'user-company');
  await expectFigures(page, ['185,10 ha', '93,01 ha']);
  await switchAccount(page, 'user-farmer');
  await expectFigures(page, ['95,12 ha', '90,65 ha']);
});

test('the client selected in the tree narrows the figures and is named', async ({ page }) => {
  await openMap(page);
  for (const [name, figures] of [
    ['Agro Group Câmpia (demo)', ['322,40 ha', '179,50 ha']],
    [COMPANY, ['185,10 ha', '93,01 ha']],
    ['Maria Ionescu (demo)', ['145,73 ha', '52,25 ha']],
    ['RO900000003', ['137,30 ha', '86,49 ha']],
  ] as const) {
    await selectClientAndOpenDashboard(page, name);
    await expectFigures(page, [...figures]);
    await expect(clientLine(page)).toHaveText(`Client selectat: ${name}`);
    await expect(clearFilter(page)).toBeVisible();
    await openScreen(page, 'Hartă');
  }
});

test('the button on the dashboard clears the filter, also on the map', async ({ page }) => {
  await openMap(page);
  await selectClientAndOpenDashboard(page, COMPANY);
  await clearFilter(page).click();
  await expectFigures(page, ALL_PARCELS);
  await expectNoFilter(page);

  await openScreen(page, 'Hartă');
  await expect(map(page)).toHaveAttribute('data-ready', 'true');
  await expect(parcelCount(page)).toHaveText('40 de parcele vizibile');
});

test('a reset on the dashboard clears the filter', async ({ page }) => {
  await openMap(page);
  await selectClientAndOpenDashboard(page, COMPANY);
  await expect(clientLine(page)).toBeVisible();

  await page.getByRole('button', { name: /^Cont:/ }).click();
  await page.getByRole('button', { name: 'Resetează datele demo' }).click();
  const dialog = page.getByRole('dialog', { name: 'Resetezi datele demo?' });
  await dialog.getByRole('button', { name: 'Resetează' }).click();
  await expect(dialog).toBeHidden();
  await expectFigures(page, ALL_PARCELS);
  await expectNoFilter(page);
});
