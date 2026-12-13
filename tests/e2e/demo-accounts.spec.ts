import { expect, test, type Page } from '@playwright/test';

const STORAGE_KEY = 'agro-harta-demo';

const menuButton = (page: Page) => page.getByRole('button', { name: /^Cont:/ });
const menu = (page: Page) => page.getByRole('region', { name: 'Meniul contului' });
const parcelCount = (page: Page) => page.getByRole('status');
const importLink = (page: Page) => page.getByRole('link', { name: 'Import SHP' });
const resetDialog = (page: Page) => page.getByRole('dialog', { name: 'Resetezi datele demo?' });

async function switchAccount(page: Page, userId: string) {
  await menuButton(page).click();
  await menu(page).getByLabel('Cont demo').selectOption(userId);
  await page.keyboard.press('Escape');
  await expect(menu(page)).toBeHidden();
}

/** Edits the stored state, because no screen changes data yet. */
async function removeStoredParcels(page: Page) {
  await page.evaluate((key) => {
    const stored = JSON.parse(localStorage.getItem(key) ?? '');
    stored.state.data.parcels = [];
    localStorage.setItem(key, JSON.stringify(stored));
  }, STORAGE_KEY);
  await page.reload();
  await expect(parcelCount(page)).toHaveText('0 parcele vizibile');
}

async function openResetDialog(page: Page) {
  await menuButton(page).click();
  await menu(page).getByRole('button', { name: 'Resetează datele demo' }).click();
  await expect(resetDialog(page)).toBeVisible();
}

test('each account shows its role, its scope and only its parcels', async ({ page }) => {
  await page.goto('/harta');
  await menuButton(page).click();
  const details = menu(page).getByRole('definition');
  const account = menu(page).getByLabel('Cont demo');
  await expect(details).toHaveText(['Administrator', 'Toți clienții']);
  await expect(parcelCount(page)).toHaveText('40 de parcele vizibile');

  await account.selectOption('user-company');
  await expect(details).toHaveText(['Utilizator companie', 'Agro Farm SRL (demo)']);
  await expect(parcelCount(page)).toHaveText('10 parcele vizibile');

  await account.selectOption('user-farmer');
  await expect(details).toHaveText(['Fermier', 'Ion Popescu (demo)']);
  await expect(parcelCount(page)).toHaveText('4 parcele vizibile');
  await expect(page.getByText('Date demonstrative', { exact: true })).toBeVisible();

  await page.reload();
  await expect(parcelCount(page)).toHaveText('4 parcele vizibile');
});

test('only accounts with the import permission can open the import screen', async ({ page }) => {
  await page.goto('/import');
  await expect(importLink(page)).toBeVisible();

  await switchAccount(page, 'user-company');
  await expect(page).toHaveURL('/import');
  await expect(page.getByRole('heading', { name: 'Import SHP' })).toBeVisible();
  await expect(importLink(page)).toBeVisible();

  await switchAccount(page, 'user-farmer');
  await expect(page).toHaveURL('/');
  await expect(importLink(page)).toHaveCount(0);

  await page.goto('/import');
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { name: 'Panou general' })).toBeVisible();
});

test('a confirmed reset restores the data and keeps the account', async ({ page }) => {
  await page.goto('/harta');
  await switchAccount(page, 'user-farmer');
  await removeStoredParcels(page);

  await openResetDialog(page);
  await resetDialog(page).getByRole('button', { name: 'Resetează' }).click();
  await expect(resetDialog(page)).toBeHidden();
  await expect(parcelCount(page)).toHaveText('4 parcele vizibile');
  await expect(menuButton(page)).toHaveText('Cont: Ion Popescu (demo), Fermier');
  await expect(page.getByText('Date demonstrative', { exact: true })).toBeVisible();

  await page.reload();
  await expect(parcelCount(page)).toHaveText('4 parcele vizibile');
  await switchAccount(page, 'user-admin');
  await expect(parcelCount(page)).toHaveText('40 de parcele vizibile');
});

test('cancelling the reset, by button or Escape, changes nothing', async ({ page }) => {
  await page.goto('/harta');
  // The state is stored on the first change, so switch once before editing it.
  await switchAccount(page, 'user-company');
  await removeStoredParcels(page);
  const cancel = resetDialog(page).getByRole('button', { name: 'Renunță' });

  for (const dismiss of [() => cancel.click(), () => page.keyboard.press('Escape')]) {
    await openResetDialog(page);
    await expect(cancel).toBeFocused();
    await dismiss();
    await expect(resetDialog(page)).toBeHidden();
    await expect(menuButton(page)).toBeFocused();
  }

  await page.reload();
  await expect(parcelCount(page)).toHaveText('0 parcele vizibile');
});
