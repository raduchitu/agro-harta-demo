/** Story 5.2: helpers for the insurance screen and the filters it shares. */
import { expect, type Page } from '@playwright/test';
import { openScreen } from './clients';
import { panel } from './map';

const FIGURE_NAMES = [
  'Suprafață totală',
  'Suprafață asigurată',
  'Suprafață neasigurată',
  'Procent asigurat',
  'Parcele asigurate',
  'Parcele neasigurate',
];

/** The figures, the filters and the table of the screen; `main` leaves out the account menu. */
export const filter = (page: Page, name: string) =>
  page.getByRole('main').getByRole('combobox', { name, exact: true });
export const insuranceTable = (page: Page) =>
  page.getByRole('table', { name: 'Parcele și polițe', exact: true });
export const insuranceRows = (page: Page) => insuranceTable(page).locator('tbody').getByRole('row');
export const clearFilters = (page: Page) =>
  page.getByRole('main').getByRole('button', { name: 'Șterge filtrele', exact: true });
export const emptyState = (page: Page) =>
  page.getByText('Nicio parcelă nu corespunde filtrelor', { exact: true });
/** The provider filter of the parcel table on the map. */
export const tableProvider = (page: Page) =>
  panel(page, 'Tabel parcele').getByRole('combobox', { name: 'Asigurător', exact: true });

export async function openInsurance(page: Page) {
  await openScreen(page, 'Asigurări');
  await expect(page.getByRole('heading', { name: 'Asigurări', level: 1 })).toBeVisible();
}

/** The text of every cell of each row, from top to bottom. */
export const rowCells = (page: Page) =>
  insuranceRows(page).evaluateAll((rows) =>
    rows.map((row) => [...row.querySelectorAll('td')].map(({ textContent }) => textContent)),
  );

/** The parcel numbers of the rows, from top to bottom. */
export const rowNumbers = async (page: Page) => (await rowCells(page)).map(([number]) => number);

/**
 * The six figures, as the screen shows them: total, insured and uninsured hectares, insured share,
 * insured and uninsured parcels.
 */
export async function expectFigures(page: Page, values: string[]) {
  const main = page.getByRole('main');
  await expect(main.getByRole('term')).toHaveText(FIGURE_NAMES);
  await expect(main.getByRole('definition')).toHaveText(values);
}
