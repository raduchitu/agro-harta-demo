import { expect, type Page } from '@playwright/test';
import { createBdd } from 'playwright-bdd';

const { Given } = createBdd();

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

Given('I am signed in as the farmer {string}', async ({ page }, name: string) => {
  await signIn(page, 'user-farmer', `Cont: ${name} (demo), Fermier`);
});
