import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';

const { Given } = createBdd();

Given('I am signed in as the administrator', async ({ page }) => {
  await page.goto('/');
  const menuButton = page.getByRole('button', { name: /^Cont:/ });
  await menuButton.click();
  await page.getByLabel('Cont demo').selectOption('user-admin');
  await page.keyboard.press('Escape');
  await expect(menuButton).toHaveText('Cont: Ana Broker (demo), Administrator');
});
