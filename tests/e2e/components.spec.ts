import { expect, test, type Page } from '@playwright/test';
import { switchAccount } from './support/map';

const TABS = ['General', 'Culturi', 'Tratamente', 'Observații', 'Modificări contur', 'Asigurare'];

const tab = (page: Page, name: string) => page.getByRole('tab', { name });
const openPanel = (page: Page) => page.getByRole('tabpanel');

test.beforeEach(async ({ page }) => {
  await page.goto('/componente');
});

test('no account has a link to the sample page', async ({ page }) => {
  for (const userId of ['user-admin', 'user-company', 'user-farmer']) {
    await switchAccount(page, userId);
    await expect(page.getByRole('heading', { name: 'Componente comune' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Panou general' })).toBeVisible();
    await expect(page.locator('a[href="/componente"]')).toHaveCount(0);
  }
});

test('a field with an error is invalid and has the error as its description', async ({ page }) => {
  const fields = [
    { field: page.getByLabel('Denumire'), error: 'Scrie denumirea.', fill: 'Parcelă' },
    {
      field: page.getByLabel('Suprafață (ha)'),
      error: 'Scrie un număr, de exemplu 30,90.',
      fill: '30,90',
    },
    { field: page.getByLabel('Cultură'), error: 'Alege cultura.', fill: null },
    { field: page.getByLabel('Data', { exact: true }), error: 'Alege data.', fill: '2026-03-15' },
  ];
  for (const { field } of fields) {
    await expect(field).toHaveAttribute('aria-invalid', 'false');
    await expect(field).toHaveAccessibleDescription('');
  }
  await page.getByRole('button', { name: 'Salvează' }).click();

  for (const { field, error, fill } of fields) {
    await expect(page.getByText(error)).toBeVisible();
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toHaveAccessibleDescription(error);
    if (fill === null) await field.selectOption('Orzoaică');
    else await field.fill(fill);
    await expect(page.getByText(error)).toHaveCount(0);
    await expect(field).toHaveAttribute('aria-invalid', 'false');
  }
  await expect(
    page.getByRole('status').filter({ hasText: 'Formularul este valid.' }),
  ).toBeVisible();
});

test('the form works with the keyboard only, also its multi-line field', async ({ page }) => {
  await page.getByLabel('Denumire').focus();
  await page.keyboard.type('Parcelă');
  await page.keyboard.press('Tab');
  await page.keyboard.type('30,90');
  await page.keyboard.press('Tab');
  await page.keyboard.type('Porumb');
  await expect(page.getByLabel('Cultură')).toHaveValue('corn');
  await page.keyboard.press('Tab');
  // Chromium shows the day, the month and the year in the order of its own language.
  await page.keyboard.type('03032026');
  await expect(page.getByLabel('Data', { exact: true })).toHaveValue('2026-03-03');
  await page.getByLabel('Note').focus();
  await page.keyboard.type('prima');
  await page.keyboard.press('Enter');
  await page.keyboard.type('a doua');
  await expect(page.getByLabel('Note')).toHaveValue('prima\na doua');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Salvează' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Formularul este valid.')).toBeVisible();
});

test('an arrow key opens the next tab in its direction, also past the ends', async ({ page }) => {
  await tab(page, 'General').focus();
  for (const [key, name] of [
    ['ArrowRight', 'Culturi'],
    ['ArrowLeft', 'General'],
    ['ArrowLeft', 'Asigurare'],
    ['ArrowRight', 'General'],
  ] as const) {
    await page.keyboard.press(key);
    await expect(tab(page, name)).toBeFocused();
    await expect(tab(page, name)).toHaveAttribute('aria-selected', 'true');
    await expect(openPanel(page)).toHaveText(`Conținutul filei „${name}”`);
  }
});

test('the panels of closed tabs stay in the page', async ({ page }) => {
  await expect(openPanel(page)).toHaveCount(1);
  await expect(page.getByRole('tabpanel', { includeHidden: true })).toHaveCount(TABS.length);
});

test('six tabs are readable and can be opened in the width of the right panel', async ({
  page,
}) => {
  const frame = await page.getByRole('tablist').boundingBox();
  if (!frame) throw new Error('No tabs');
  expect(frame.width).toBeLessThanOrEqual(320);
  await expect(page.getByRole('tab')).toHaveText(TABS);

  for (const name of TABS) {
    const cut = await tab(page, name).evaluate((node) => node.scrollWidth > node.clientWidth);
    expect(cut, name).toBe(false);
    const box = await tab(page, name).boundingBox();
    if (!box) throw new Error(`The tab ${name} is not visible`);
    expect(box.x).toBeGreaterThanOrEqual(frame.x);
    expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width);
    await tab(page, name).click();
    await expect(openPanel(page)).toHaveText(`Conținutul filei „${name}”`);
  }
});

test('Escape closes a dialog and returns the focus to the button that opened it', async ({
  page,
}) => {
  for (const [opener, title] of [
    ['Deschide dialogul', 'Dialog de exemplu'],
    ['Deschide confirmarea', 'Ștergi exemplul?'],
  ] as const) {
    const button = page.getByRole('button', { name: opener });
    const dialog = page.getByRole('dialog', { name: title });
    await button.focus();
    // Twice: the page must notice the first close, or the dialog cannot open again.
    for (let round = 0; round < 2; round += 1) {
      await page.keyboard.press('Enter');
      await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(button).toBeFocused();
      // The browser reports the close a few milliseconds later; then the content is removed.
      await expect(page.locator('dialog button')).toHaveCount(0);
    }
  }
});

test('a dialog closed by its own button discards its form', async ({ page }) => {
  const opener = page.getByRole('button', { name: 'Deschide dialogul' });
  const dialog = page.getByRole('dialog', { name: 'Dialog de exemplu' });
  const name = dialog.getByLabel('Denumire');
  await opener.click();
  await name.fill('Parcelă');
  await dialog.getByRole('button', { name: 'Închide' }).click();
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.click();
  await expect(name).toHaveValue('');
});

test('only an error message interrupts a screen reader', async ({ page }) => {
  await expect(page.getByRole('alert')).toHaveText(['Eroare']);
  await expect(page.getByRole('status')).toHaveText(['Informație', 'Reușită', 'Avertisment']);
});

test('the white box of a page grows with content taller than the screen', async ({ page }) => {
  const lastSection = page.locator('main section').last();
  const [boxBottom, sectionBottom] = await lastSection.evaluate((section) =>
    [section.parentElement ?? section, section].map((node) => node.getBoundingClientRect().bottom),
  );
  expect(sectionBottom).toBeGreaterThan(900);
  expect(boxBottom).toBeGreaterThanOrEqual(sectionBottom ?? Infinity);
});

test('every control that the keyboard reaches shows its focus', async ({ page }) => {
  const main = page.getByRole('main');
  await main.getByRole('button', { name: 'Principal' }).focus();
  // Three buttons, five fields and "save", one tab of the set, and the two buttons for dialogs.
  // The date field has four stops: day, month, year and the calendar.
  const reached = new Set<string>();
  for (let press = 0; press < 20; press += 1) {
    const focus = await page.evaluate(() => {
      const element = document.activeElement;
      if (!element?.closest('main')) return null;
      const { outlineStyle, outlineWidth } = getComputedStyle(element);
      return {
        name: element.id || (element.textContent ?? ''),
        outline: `${outlineStyle} ${outlineWidth}`,
      };
    });
    if (!focus) break;
    expect(focus.outline, focus.name).toBe('solid 2px');
    reached.add(focus.name);
    await page.keyboard.press('Tab');
  }
  expect(reached.size).toBe(12);
});
