/** Helpers for the clients screen, shared by its browser tests. */
import { expect, type Locator, type Page } from '@playwright/test';
import { map } from './map';

/**
 * Every row for the administrator: the name, then the CUI or CNP with the county, then the
 * assigned users, then the parcels.
 */
export const ALL_ROWS = [
  'Agro Group Câmpia (demo) | 16 parcele',
  'Agro Farm SRL (demo) | CUI DEMO-0001, Ialomița | Utilizatori asociați: Mihai Agro Farm (demo) | 10 parcele',
  'RO900000001 | 6 parcele',
  'RO900000002 | 4 parcele',
  'Green Fields SRL (demo) | CUI DEMO-0002, Călărași | 6 parcele',
  'RO900000003 | 6 parcele',
  'Dobrogea Agri Holding (demo) | 7 parcele',
  'Terra Dobrogea SRL (demo) | CUI DEMO-0003, Constanța | 7 parcele',
  'RO900000004 | 7 parcele',
  'Teleorman Cereale SRL (demo) | CUI DEMO-0004, Teleorman | 6 parcele',
  'RO900000005 | 6 parcele',
  'Ion Popescu (demo) | CNP DEMO-1001, Ialomița | Utilizatori asociați: Ion Popescu (demo) | 4 parcele',
  'RO900000006 | 4 parcele',
  'Maria Ionescu (demo) | CNP DEMO-1002, Ilfov | 5 parcele',
  'RO900000007 | 5 parcele',
  'Vasile Dumitru (demo) | CNP DEMO-1003, Teleorman | 2 parcele',
  'RO900000008 | 2 parcele',
];

export const hierarchy = (page: Page) => page.getByRole('list', { name: 'Ierarhie clienți' });
/** The row of a client, without the rows below it. */
export const row = (page: Page, name: string) =>
  hierarchy(page)
    .locator('li > div')
    .filter({ has: page.getByText(name, { exact: true }) });
/** The client with everything below it. */
export const branch = (page: Page, name: string) => row(page, name).locator('..');
export const toggle = (page: Page, name: string) =>
  hierarchy(page).getByRole('button', { name: `Conținut: ${name}`, exact: true });
export const form = (page: Page) => page.getByRole('dialog');
export const submit = (page: Page) => form(page).getByRole('button', { name: 'Salvează' }).click();

export async function expectSaved(page: Page) {
  await submit(page);
  await expect(form(page)).toBeHidden();
}

export const addButton = (page: Page, type: 'holding' | 'companie' | 'fermier') =>
  page.getByRole('button', { name: `Adaugă ${type}` });
export const textField = (page: Page, name: 'Nume' | 'CUI' | 'CNP') =>
  form(page).getByRole('textbox', { name, exact: true });
export const countyField = (page: Page) => form(page).getByRole('combobox', { name: 'Județ' });
export const holdingField = (page: Page) => form(page).getByRole('combobox', { name: 'Holding' });

export const roButton = (page: Page, name: string) =>
  hierarchy(page).getByRole('button', { name: `Adaugă cod RO: ${name}`, exact: true });
export const roCodeField = (page: Page) =>
  form(page).getByRole('textbox', { name: 'Cod RO', exact: true });

export async function addRoCode(page: Page, name: string, code: string) {
  await roButton(page, name).click();
  await roCodeField(page).fill(code);
  await expectSaved(page);
}

/** The message beside the field, which a screen reader reads with the field. */
export const expectError = (field: Locator, message: string) =>
  expect(field).toHaveAccessibleDescription(message);

/** The visible rows, in the form of `ALL_ROWS`. */
const visibleRows = (page: Page) =>
  hierarchy(page)
    .locator('li > div:visible')
    .evaluateAll((rows) =>
      rows.map((element) =>
        [...element.querySelectorAll('p, :scope > span:last-of-type')]
          .map(({ textContent }) => textContent)
          .filter((text) => text !== '')
          .join(' | '),
      ),
    );
export const expectRows = (page: Page, rows: string[]) =>
  expect.poll(() => visibleRows(page)).toEqual(rows);

export const storedData = (page: Page) => page.evaluate(() => JSON.stringify({ ...localStorage }));

type Screen =
  'Panou general' | 'Clienți' | 'Hartă' | 'Import SHP' | 'Detalii parcelă' | 'Asigurări';

/** Moves with the navigation, because a page reload clears the client filter and the parcel. */
export async function openScreen(page: Page, name: Screen) {
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  await nav.getByRole('link', { name, exact: true }).click();
  if (name === 'Hartă') await expect(map(page)).toHaveAttribute('data-ready', 'true');
}
