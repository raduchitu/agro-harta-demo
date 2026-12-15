import { expect, type Page } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { openMap, stubTiles, tableRow } from '../support/map';

const { Before, Given, When } = createBdd();

Before(async ({ page }) => {
  await stubTiles(page);
});

async function signIn(page: Page, userId: string, menuText: string) {
  await page.goto('/');
  const menuButton = page.getByRole('button', { name: /^Cont:/ });
  await menuButton.click();
  await page.getByLabel('Cont demo').selectOption(userId);
  await page.keyboard.press('Escape');
  await expect(menuButton).toHaveText(menuText);
}

Given('I am signed in as the administrator', async ({ page }) => {
  await signIn(page, 'user-admin', 'Cont: Ana Broker (demo), Administrator');
});

Given('I am signed in as the company user', async ({ page }) => {
  await signIn(page, 'user-company', 'Cont: Mihai Agro Farm (demo), Utilizator companie');
});

Given('I am signed in as the farmer {string}', async ({ page }, name: string) => {
  await signIn(page, 'user-farmer', `Cont: ${name} (demo), Fermier`);
});

When('I select the parcel {string}', async ({ page }, parcelNumber: string) => {
  await openMap(page);
  const row = tableRow(page, parcelNumber);
  await row.getByRole('button').click();
  await expect(row).toHaveAttribute('aria-current', 'true');
});
