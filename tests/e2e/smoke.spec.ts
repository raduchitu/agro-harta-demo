import { expect, test, type Page } from '@playwright/test';

const SCREENS = [
  ['Clienți', '/clienti'],
  ['Hartă', '/harta'],
  ['Import SHP', '/import'],
  ['Detalii parcelă', '/parcela'],
  ['Asigurări', '/asigurari'],
  ['Panou general', '/'],
] as const;

const MAP_LABEL = 'Hartă cu blocuri fizice și parcele';

async function openMap(page: Page) {
  await page.goto('/harta');
  await expect(page.getByRole('region', { name: MAP_LABEL })).toHaveAttribute('data-ready', 'true');
}

test('the navigation opens all six screens without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    // Tile servers may be unreachable; the application must still work.
    if (message.type() === 'error' && !/Failed to load resource|AJAXError/.test(message.text())) {
      errors.push(message.text());
    }
  });
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  for (const [name, path] of SCREENS) {
    await nav.getByRole('link', { name, exact: true }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByText('Date demonstrative', { exact: true })).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('the map explorer shows the map between its three panels', async ({ page }) => {
  await openMap(page);
  for (const name of ['Clienți și straturi', 'Parcela selectată']) {
    await expect(page.getByRole('complementary', { name })).toBeVisible();
  }
  await expect(page.getByRole('region', { name: 'Tabel parcele' })).toBeVisible();
  await expect(page.getByText('Hartă demo', { exact: true })).toBeVisible();
});

test('the import screen offers the sample files', async ({ page, request }) => {
  await page.goto('/import');
  const links = page.getByRole('link', { name: /\.zip$/ });
  await expect(links).toHaveCount(3);
  for (const link of await links.all()) {
    const response = await request.get((await link.getAttribute('href')) ?? '');
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0, 2).toString()).toBe('PK');
  }
});
