/** Story 4.7: helpers for new clients, the correction of a code, the destination and earlier data. */
import { expect, type Page } from '@playwright/test';
import { STORAGE_KEY, STORE_VERSION } from '@/store/createAppStore';
import { withTwoCodes } from '../../support/twoCodes';
import { addButton, countyField, expectSaved, form, hierarchy, textField } from './clients';
import { clientField, confirmButton, preview } from './import';
import { SEED } from './map';

/** The new client of a test. The demo data has no client without a code. */
export const NEW_COMPANY = 'Companie Test SRL';
export const NEW_COMPANY_ROW = `${NEW_COMPANY} | CUI TEST-0001, Dolj | 0 parcele`;
export const NEW_FARMER = 'Fermier Test';
export const NEW_FARMER_ROW = `${NEW_FARMER} | CNP TEST-1001, Olt | 0 parcele`;

export const EXPLANATION =
  'Codul unic de identificare atribuit de APIA, format din RO urmat de cel puțin 9 cifre.';
export const INVALID_CODE = 'Scrie RO urmat de cel puțin 9 cifre, de exemplu RO900000099.';
export const TAKEN_CODE = 'Codul APIA (RO) este deja înregistrat.';

/** On the clients screen. */
export async function addCompany(page: Page, name = NEW_COMPANY, taxId = 'TEST-0001') {
  await addButton(page, 'companie').click();
  await textField(page, 'Nume').fill(name);
  await textField(page, 'CUI').fill(taxId);
  await countyField(page).selectOption('Dolj');
  await expectSaved(page);
}

/** On the clients screen. */
export async function addFarmer(page: Page, name = NEW_FARMER, cnp = 'TEST-1001') {
  await addButton(page, 'fermier').click();
  await textField(page, 'Nume').fill(name);
  await textField(page, 'CNP').fill(cnp);
  await countyField(page).selectOption('Olt');
  await expectSaved(page);
}

/** On the clients screen. The company user then sees this client too. */
export async function shareWithCompanyUser(page: Page, name = NEW_COMPANY) {
  await page.getByRole('button', { name: 'Modifică accesul: Mihai Agro Farm (demo)' }).click();
  await form(page).getByRole('checkbox', { name, exact: true }).check();
  await expectSaved(page);
}

export const editButton = (page: Page, name: string) =>
  hierarchy(page).getByRole('button', { name: `Modifică: ${name}`, exact: true });
export const correctButton = (page: Page, code: string) =>
  hierarchy(page).getByRole('button', { name: `Corectează codul APIA (RO): ${code}`, exact: true });

export const chooseClient = (page: Page, label: string) =>
  clientField(page).selectOption({ label });

export const acknowledgment = (page: Page) => preview(page).getByRole('checkbox');

/** What the preview says about the client, the code and the number of parcels. */
export async function expectDestination(page: Page, client: string, code: string, count: number) {
  await expect(preview(page).getByRole('term')).toHaveText(['Client', 'Cod APIA (RO)', 'Parcele']);
  await expect(preview(page).getByRole('definition')).toHaveText([client, code, String(count)]);
}

/** The import is stored only after a tick, which names the client and the code. */
export async function expectNeedsAcknowledgment(page: Page, name: string, code: string) {
  await expect(acknowledgment(page)).toHaveAccessibleName(
    `Confirm că parcelele se importă pentru clientul ${name}, cod APIA (RO) ${code}.`,
  );
  await expect(acknowledgment(page)).not.toBeChecked();
  await expect(confirmButton(page)).toBeDisabled();
}

/** The browser has data from before story 4.7, with two codes for "Agro Farm SRL (demo)". */
export async function storeTwoCodes(page: Page) {
  const state = { data: withTwoCodes(SEED), currentUserId: 'user-admin' };
  await page.goto('/');
  await page.evaluate(([key, text]) => localStorage.setItem(key, text), [
    STORAGE_KEY,
    JSON.stringify({ state, version: STORE_VERSION }),
  ] as const);
}
