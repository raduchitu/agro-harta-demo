import { expect, test, type Page } from '@playwright/test';

const FULL_TREE = [
  'Agro Group Câmpia (demo), 16 parcele',
  'Agro Farm SRL (demo), 10 parcele',
  'RO900000001, 6 parcele',
  'RO900000002, 4 parcele',
  'Green Fields SRL (demo), 6 parcele',
  'RO900000003, 6 parcele',
  'Dobrogea Agri Holding (demo), 7 parcele',
  'Terra Dobrogea SRL (demo), 7 parcele',
  'RO900000004, 7 parcele',
  'Teleorman Cereale SRL (demo), 6 parcele',
  'RO900000005, 6 parcele',
  'Ion Popescu (demo), 4 parcele',
  'RO900000006, 4 parcele',
  'Maria Ionescu (demo), 5 parcele',
  'RO900000007, 5 parcele',
  'Vasile Dumitru (demo), 2 parcele',
  'RO900000008, 2 parcele',
];
const TOP_LEVEL = [
  'Agro Group Câmpia (demo)',
  'Dobrogea Agri Holding (demo)',
  'Teleorman Cereale SRL (demo)',
  'Ion Popescu (demo)',
  'Maria Ionescu (demo)',
  'Vasile Dumitru (demo)',
];

const tree = (page: Page) => page.getByRole('list', { name: 'Ierarhie clienți' });
/** The button that selects a node; its accessible name ends with the parcel count. */
const nodes = (page: Page) => tree(page).getByRole('button', { name: /parcel/ });
const node = (page: Page, name: string) => tree(page).getByRole('button', { name: `${name}, ` });
/** The coloured row around a node's two buttons. */
const row = (page: Page, name: string) => node(page, name).locator('..');
const toggle = (page: Page, name: string) =>
  tree(page).getByRole('button', { name: `Conținut: ${name}` });
const clearFilter = (page: Page) => page.getByRole('button', { name: 'Șterge filtrul' });
const parcelCount = (page: Page) => page.getByRole('status');

async function nodeNames(page: Page) {
  return nodes(page).evaluateAll((buttons) =>
    buttons.map((button) => button.getAttribute('aria-label')),
  );
}

async function switchAccount(page: Page, userId: string) {
  const menu = page.getByRole('region', { name: 'Meniul contului' });
  await page.getByRole('button', { name: /^Cont:/ }).click();
  await menu.getByLabel('Cont demo').selectOption(userId);
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/harta');
  await expect(nodes(page).first()).toBeVisible();
});

test('the administrator sees every client in its place with its parcel count', async ({ page }) => {
  expect(await nodeNames(page)).toEqual(FULL_TREE);
  const topLevel = tree(page).locator(':scope > li > div');
  await expect(topLevel).toHaveCount(TOP_LEVEL.length);
  for (const [index, name] of TOP_LEVEL.entries()) {
    await expect(topLevel.nth(index)).toContainText(name);
  }
});

test('a collapsed holding hides its companies until it is expanded', async ({ page }) => {
  const holding = toggle(page, 'Agro Group Câmpia (demo)');
  await holding.click();
  await expect(holding).toHaveAttribute('aria-expanded', 'false');
  await expect(nodes(page)).toHaveCount(FULL_TREE.length - 5);
  await expect(node(page, 'Agro Farm SRL (demo)')).toHaveCount(0);
  await expect(node(page, 'Green Fields SRL (demo)')).toHaveCount(0);
  await expect(parcelCount(page)).toHaveText('40 de parcele vizibile');

  await holding.click();
  await expect(holding).toHaveAttribute('aria-expanded', 'true');
  expect(await nodeNames(page)).toEqual(FULL_TREE);
});

test('a selected node narrows the parcels, not the tree, until the filter is cleared', async ({
  page,
}) => {
  await expect(clearFilter(page)).toHaveCount(0);
  for (const [name, count] of [
    ['Agro Group Câmpia (demo)', 16],
    ['RO900000002', 4],
    ['Maria Ionescu (demo)', 5],
    ['Agro Farm SRL (demo)', 10],
  ] as const) {
    await node(page, name).click();
    await expect(parcelCount(page)).toHaveText(`${String(count)} parcele vizibile`);
    await expect(tree(page).locator('[aria-current="true"]')).toHaveCount(1);
    await expect(node(page, name)).toHaveAttribute('aria-current', 'true');
    expect(await nodeNames(page)).toEqual(FULL_TREE);
  }

  await clearFilter(page).click();
  await expect(parcelCount(page)).toHaveText('40 de parcele vizibile');
  await expect(tree(page).locator('[aria-current="true"]')).toHaveCount(0);
  await expect(clearFilter(page)).toHaveCount(0);
});

test('a collapsed row is marked, lighter, while it hides the selected node', async ({ page }) => {
  const background = (name: string) =>
    row(page, name).evaluate((element) => getComputedStyle(element).backgroundColor);
  // Without this the hover colour of the last clicked row would count as a mark.
  const collapse = async (name: string) => {
    await toggle(page, name).click();
    await page.mouse.move(0, 0);
  };
  const unmarked = await background('Agro Group Câmpia (demo)');
  await node(page, 'RO900000002').click();
  const selected = await background('RO900000002');

  await collapse('Agro Farm SRL (demo)');
  const hidesSelected = await background('Agro Farm SRL (demo)');
  expect(hidesSelected).not.toBe(unmarked);
  expect(hidesSelected).not.toBe(selected);
  // The holding is open: the marked company is visible under it.
  expect(await background('Agro Group Câmpia (demo)')).toBe(unmarked);

  await collapse('Agro Group Câmpia (demo)');
  expect(await background('Agro Group Câmpia (demo)')).toBe(hidesSelected);
  await expect(node(page, 'Agro Group Câmpia (demo)')).toHaveAttribute('aria-current', 'false');

  await clearFilter(page).click();
  await page.mouse.move(0, 0);
  expect(await background('Agro Group Câmpia (demo)')).toBe(unmarked);
});

test('the map fits the parcels again when the next node has the same ones', async ({ page }) => {
  const map = page.getByRole('region', { name: 'Hartă cu blocuri fizice și parcele' });
  await expect(map).toHaveAttribute('data-ready', 'true');
  // The scale bar is the only text that depends on the map's position.
  const scale = map.locator('.maplibregl-ctrl-scale');
  const initialScale = await scale.textContent();

  await node(page, 'Terra Dobrogea SRL (demo)').click();
  await expect(scale).not.toHaveText(initialScale ?? '');
  const fittedScale = (await scale.textContent()) ?? '';

  for (const name of ['RO900000004', 'RO900000004']) {
    await map.getByRole('button', { name: 'Zoom out' }).click();
    await expect(scale).not.toHaveText(fittedScale);
    await node(page, name).click();
    await expect(scale).toHaveText(fittedScale);
  }
});

test('the farmer sees only the own name and RO identifier', async ({ page }) => {
  await switchAccount(page, 'user-farmer');
  expect(await nodeNames(page)).toEqual([
    'Ion Popescu (demo), 4 parcele',
    'RO900000006, 4 parcele',
  ]);
});

test('the company user sees only the own company under the parent holding', async ({ page }) => {
  await switchAccount(page, 'user-company');
  expect(await nodeNames(page)).toEqual([
    'Agro Group Câmpia (demo), 10 parcele',
    'Agro Farm SRL (demo), 10 parcele',
    'RO900000001, 6 parcele',
    'RO900000002, 4 parcele',
  ]);
});

test('every level starts expanded again after an account switch', async ({ page }) => {
  await toggle(page, 'Agro Farm SRL (demo)').click();
  await toggle(page, 'Agro Group Câmpia (demo)').click();
  await switchAccount(page, 'user-company');
  await expect(nodes(page)).toHaveCount(4);
  await switchAccount(page, 'user-admin');
  await expect(nodes(page)).toHaveCount(FULL_TREE.length);
});

test('an account switch, a demo reset and a reload clear the filter', async ({ page }) => {
  const company = node(page, 'Agro Farm SRL (demo)');
  await company.click();
  await expect(parcelCount(page)).toHaveText('10 parcele vizibile');
  await switchAccount(page, 'user-farmer');
  await expect(parcelCount(page)).toHaveText('4 parcele vizibile');
  await switchAccount(page, 'user-admin');
  await expect(parcelCount(page)).toHaveText('40 de parcele vizibile');

  await company.click();
  await expect(parcelCount(page)).toHaveText('10 parcele vizibile');
  await page.getByRole('button', { name: /^Cont:/ }).click();
  await page.getByRole('button', { name: 'Resetează datele demo' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Resetează' }).click();
  await expect(parcelCount(page)).toHaveText('40 de parcele vizibile');
  await expect(clearFilter(page)).toHaveCount(0);

  await company.click();
  await expect(parcelCount(page)).toHaveText('10 parcele vizibile');
  await page.reload();
  await expect(parcelCount(page)).toHaveText('40 de parcele vizibile');
  await expect(clearFilter(page)).toHaveCount(0);
});

test('the keyboard alone collapses, expands, selects and clears', async ({ page }) => {
  const holding = toggle(page, 'Agro Group Câmpia (demo)');
  // The account menu button is the last control before the tree.
  await page.getByRole('button', { name: /^Cont:/ }).focus();
  await page.keyboard.press('Tab');
  await expect(holding).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(node(page, 'Agro Farm SRL (demo)')).toHaveCount(0);
  await page.keyboard.press('Space');
  await expect(node(page, 'Agro Farm SRL (demo)')).toBeVisible();

  await page.keyboard.press('Tab');
  await expect(node(page, 'Agro Group Câmpia (demo)')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(parcelCount(page)).toHaveText('16 parcele vizibile');

  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(clearFilter(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(parcelCount(page)).toHaveText('40 de parcele vizibile');
  // The button is gone, but the next Tab must still reach the tree.
  await page.keyboard.press('Tab');
  await expect(holding).toBeFocused();
});
