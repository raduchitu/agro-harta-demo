import { expect, test, type Page } from '@playwright/test';
import { currentCrop } from '@/domain/parcel';
import type { CoverageStatus } from '@/domain/types';
import { today } from '@/lib/dates';
import { formatDate, parseDecimal } from '@/lib/format';
import common from '@/lib/locale.ro';
import { parcelStyle } from '@/map/layers/cropStyle';
import { coverageStyle } from '@/map/layers/insurance';
import { BLOCK_STYLE } from '@/map/layers/physicalBlocks';
import { expectColour } from './support/colours';
import {
  map,
  openMap,
  parcelSummary,
  SEED,
  stubTiles,
  switchAccount,
  tableRow,
} from './support/map';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Calendar days are counted in UTC, so a change of the clock cannot skip one. */
const dayFromToday = (days: number) =>
  new Date(Date.parse(today()) + days * DAY_MS).toISOString().slice(0, 10);
const TODAY = today();
const YESTERDAY = dayFromToday(-1);
const TOMORROW = dayFromToday(1);
const NEXT_YEAR = dayFromToday(365);

/** In the demo data, 001 has a policy for its 30,90 ha and 002 has none for its 32,71 ha. */
const INSURED = '001';
const UNINSURED = '002';
const OTHER_PARCEL = '003';
const INSURED_HA = 30.9;
const UNINSURED_HA = 32.71;
/** The dashboard shows rounded hectares, so a difference can be off by one hundredth. */
const DASHBOARD_TOLERANCE_HA = 0.011;

const NONE = 'Parcela nu are nicio poliță înregistrată.';
const ACTIVE = 'Activă';
const ENDS_SOON = 'Activă, expiră în cel mult 30 de zile';
/** The column of the status in the parcel table. */
const STATUS_COLUMN = 7;

const tab = (page: Page, name: string) =>
  page.getByRole('main').getByRole('tab', { name, exact: true });
const insuranceTab = (page: Page) =>
  page.getByRole('main').getByRole('tabpanel', { name: 'Asigurare', exact: true });
const field = (page: Page, name: string) => insuranceTab(page).getByLabel(name, { exact: true });
const button = (page: Page, name: string) =>
  insuranceTab(page).getByRole('button', { name, exact: true });
/** The values of the policy section: the status alone, or with the term and the eight fields. */
const values = (page: Page) => insuranceTab(page).getByRole('definition');
const errors = (page: Page) => insuranceTab(page).locator('form').getByRole('paragraph');
const unsavedQuestion = (page: Page) =>
  page.getByRole('dialog', { name: 'Continui fără salvare?', exact: true });
const deleteQuestion = (page: Page) =>
  page.getByRole('dialog', { name: 'Ștergi polița?', exact: true });
const selectRow = (page: Page, number: string) =>
  tableRow(page, number).getByRole('button').click();

async function openInsurance(page: Page, number: string) {
  await selectRow(page, number);
  await expect(parcelSummary(page).first()).toHaveText(number);
  await tab(page, 'Asigurare').click();
}

/** Moves with the navigation, because a page reload clears the selected parcel. */
async function openScreen(page: Page, name: 'Panou general' | 'Hartă' | 'Detalii parcelă') {
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  await nav.getByRole('link', { name, exact: true }).click();
}

interface FormInput {
  number?: string;
  provider?: string;
  product?: string;
  area?: string;
  crop?: string;
  amount?: string;
  startsOn?: string;
  endsOn?: string;
}

const VALID: Required<FormInput> = {
  number: 'TEST-1',
  provider: 'Asigurător test',
  product: 'Produs test',
  area: '32,71',
  crop: 'Porumb',
  amount: '150.000,50',
  startsOn: TODAY,
  endsOn: NEXT_YEAR,
};
/** The policy section after `VALID` is saved. */
const VALID_SHOWN = [
  'Asigurată',
  ACTIVE,
  'TEST-1',
  'Asigurător test',
  'Produs test',
  '32,71 ha',
  'Porumb',
  '150.000,50 RON',
  formatDate(TODAY),
  formatDate(NEXT_YEAR),
];

async function fillForm(page: Page, input: FormInput) {
  const { number, provider, product, area, crop, amount, startsOn, endsOn } = input;
  if (number !== undefined) await field(page, 'Număr poliță').fill(number);
  if (provider !== undefined) await field(page, 'Asigurător').fill(provider);
  if (product !== undefined) await field(page, 'Produs').fill(product);
  if (area !== undefined) await field(page, 'Suprafață asigurată (ha)').fill(area);
  if (crop !== undefined) await field(page, 'Cultură asigurată').selectOption(crop);
  if (amount !== undefined) await field(page, 'Sumă asigurată (RON)').fill(amount);
  if (startsOn !== undefined) await field(page, 'Data de început').fill(startsOn);
  if (endsOn !== undefined) await field(page, 'Data de sfârșit').fill(endsOn);
}

/** Saves the open form. A saved form closes. */
async function save(page: Page) {
  await button(page, 'Salvează').click();
  await expect(button(page, 'Salvează')).toHaveCount(0);
}

/** Adds a policy to the selected parcel, which has none. */
async function addPolicy(page: Page, input: FormInput = {}) {
  await button(page, 'Adaugă').click();
  await fillForm(page, { ...VALID, ...input });
  await save(page);
}

/** The form refuses to save: it stays open with exactly these messages. */
async function expectRefused(page: Page, messages: string[]) {
  await button(page, 'Salvează').click();
  await expect(errors(page)).toHaveText(messages);
}

/** Closes the form. The parcel still has no policy. */
async function expectNothingSaved(page: Page) {
  await button(page, 'Renunță').click();
  await expect(values(page)).toHaveText(['Neasigurată']);
  await expect(insuranceTab(page)).toContainText(NONE);
}

/** The insured and the uninsured hectares on the dashboard. */
async function dashboardFigures(page: Page) {
  await openScreen(page, 'Panou general');
  const figures = page.getByRole('main').getByRole('definition');
  await expect(figures).toHaveCount(2);
  const [insured, uninsured] = (await figures.allTextContents()).map((text) =>
    parseDecimal(text.replace('ha', '')),
  );
  if (insured == null || uninsured == null) throw new Error('No figures on the dashboard');
  return { insured, uninsured };
}

/** Runs the change on the map and compares the dashboard before and after it. */
async function expectInsuredToGrow(page: Page, hectares: number, change: () => Promise<void>) {
  const before = await dashboardFigures(page);
  await openScreen(page, 'Hartă');
  await expect(map(page)).toHaveAttribute('data-ready', 'true');
  await change();
  const after = await dashboardFigures(page);
  const grown = after.insured - before.insured;
  const fallen = before.uninsured - after.uninsured;
  expect(Math.abs(grown - hectares)).toBeLessThan(DASHBOARD_TOLERANCE_HA);
  expect(Math.abs(fallen - hectares)).toBeLessThan(DASHBOARD_TOLERANCE_HA);
}

/** The insurance tab, the table, the map and "General" show this status for the selected parcel. */
async function expectStatusEverywhere(page: Page, number: string, status: CoverageStatus) {
  const name = common.coverage[status];
  await expect(values(page).first()).toHaveText(name);
  await expect(tableRow(page, number).getByRole('cell').nth(STATUS_COLUMN)).toHaveText(name);
  const parcel = SEED.parcels.find((candidate) => candidate.number === number);
  const crop = currentCrop(SEED.crops, parcel?.id ?? '')?.type;
  await page.getByRole('checkbox', { name: 'Asigurări' }).check();
  await expectColour(page, number, [BLOCK_STYLE, parcelStyle(crop), coverageStyle(status)]);
  await tab(page, 'General').click();
  await expect(parcelSummary(page).last()).toHaveText(name);
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
  await openMap(page);
});

test('an added policy is shown with every field, and every view follows it, also after a reload', async ({
  page,
}) => {
  await expectInsuredToGrow(page, UNINSURED_HA, async () => {
    await openInsurance(page, UNINSURED);
    await expect(values(page)).toHaveText(['Neasigurată']);
    await expect(insuranceTab(page)).toContainText(NONE);

    await addPolicy(page);
    await expect(values(page)).toHaveText(VALID_SHOWN);
    await expect(insuranceTab(page)).not.toContainText(NONE);
    await expectStatusEverywhere(page, UNINSURED, 'insured');
  });

  // A full page load, so the policy comes from the browser's storage.
  await openMap(page);
  await openInsurance(page, UNINSURED);
  await expect(values(page)).toHaveText(VALID_SHOWN);
  await expectStatusEverywhere(page, UNINSURED, 'insured');
});

test('a policy from tomorrow has not started and changes no dashboard figure', async ({ page }) => {
  await expectInsuredToGrow(page, 0, async () => {
    await openInsurance(page, UNINSURED);
    await addPolicy(page, { startsOn: TOMORROW });
    await expect(values(page).nth(1)).toHaveText('Neîncepută');
    await expectStatusEverywhere(page, UNINSURED, 'attention');
  });
});

test('an edit starts with the saved values and changes only the new one', async ({ page }) => {
  await openInsurance(page, INSURED);
  const before = await values(page).allTextContents();
  await button(page, 'Modifică').click();
  await expect(field(page, 'Număr poliță')).toHaveValue(before[2] ?? '');
  await expect(field(page, 'Suprafață asigurată (ha)')).toHaveValue('30,90');

  await fillForm(page, { provider: 'Asigurător nou' });
  await save(page);
  await expect(values(page)).toHaveText(before.with(3, 'Asigurător nou'));
});

test('the status and the term of the demo policies', async ({ page }) => {
  for (const [number, status, term] of [
    ['001', 'Asigurată', ACTIVE],
    ['016', 'Necesită atenție', ENDS_SOON],
    ['009', 'Neasigurată', 'Expirată'],
    // Active, but only 29,31 of 48,85 ha are insured.
    ['004', 'Necesită atenție', ACTIVE],
  ] as const) {
    await openInsurance(page, number);
    await expect(values(page)).toHaveCount(VALID_SHOWN.length);
    await expect(values(page).first()).toHaveText(status);
    await expect(values(page).nth(1)).toHaveText(term);
  }
});

test.describe('the form saves nothing and names the field', () => {
  test.beforeEach(async ({ page }) => {
    await openInsurance(page, UNINSURED);
    await button(page, 'Adaugă').click();
  });

  test('for empty fields, and for texts of only spaces', async ({ page }) => {
    await expectRefused(page, [
      'Completează numărul poliței.',
      'Completează asigurătorul.',
      'Completează produsul.',
      'Completează suprafața asigurată.',
      'Alege cultura asigurată.',
      'Completează suma asigurată.',
      'Completează data de început.',
      'Completează data de sfârșit.',
    ]);

    await fillForm(page, { ...VALID, number: '  ', provider: '  ', product: '  ' });
    await expectRefused(page, [
      'Completează numărul poliței.',
      'Completează asigurătorul.',
      'Completează produsul.',
    ]);
    await expectNothingSaved(page);
  });

  test('for an end before the start, but not for a policy of one day', async ({ page }) => {
    const message = 'Data de sfârșit nu poate fi înainte de data de început.';
    await fillForm(page, { ...VALID, startsOn: TODAY, endsOn: YESTERDAY });
    await expectRefused(page, [message]);
    await expect(field(page, 'Data de sfârșit')).toHaveAccessibleDescription(message);
    await expect(values(page)).toHaveText(['Neasigurată']);

    await fillForm(page, { endsOn: TODAY });
    await save(page);
    // It ends today, so within 30 days.
    await expect(values(page).first()).toHaveText('Necesită atenție');
    await expect(values(page).nth(1)).toHaveText(ENDS_SOON);
  });

  test('for a start year typed with two digits', async ({ page }) => {
    const message = 'Data de început nu poate fi înainte de 01.01.2000.';
    await fillForm(page, { ...VALID, startsOn: '0026-12-15' });
    await expectRefused(page, [message]);
    await expect(field(page, 'Data de început')).toHaveAccessibleDescription(message);
    await expectNothingSaved(page);
  });

  test('for a wrong area or amount', async ({ page }) => {
    const areaInvalid = 'Suprafața asigurată trebuie să fie un număr mai mare decât zero.';
    const amountInvalid = 'Suma asigurată trebuie să fie un număr mai mare decât zero.';
    const areaTooLarge = 'Suprafața asigurată depășește suprafața parcelei, de 32,71 ha.';
    await fillForm(page, { ...VALID, area: '100' });
    await expectRefused(page, [areaTooLarge]);
    await expect(field(page, 'Suprafață asigurată (ha)')).toHaveAccessibleDescription(areaTooLarge);

    for (const text of ['0', '0,001', 'abc']) {
      await fillForm(page, { area: text, amount: VALID.amount });
      await expectRefused(page, [areaInvalid]);
      await fillForm(page, { area: VALID.area, amount: text });
      await expectRefused(page, [amountInvalid]);
    }
    await expect(field(page, 'Sumă asigurată (RON)')).toHaveAccessibleDescription(amountInvalid);
    await expectNothingSaved(page);
  });
});

test('the date fields keep a typed year to four digits', async ({ page }) => {
  await openInsurance(page, UNINSURED);
  await button(page, 'Adaugă').click();
  for (const name of ['Data de început', 'Data de sfârșit']) {
    // The same day and month, because the language of the computer decides their order in the field.
    await field(page, name).pressSequentially('121220261');
    await expect(field(page, name)).toHaveValue(/^\d{4}-12-12$/);
  }
});

test('the insured crop can be every crop except uncultivated land', async ({ page }) => {
  await openInsurance(page, UNINSURED);
  await button(page, 'Adaugă').click();
  const { uncultivated, ...insurable } = common.crop;
  const options = field(page, 'Cultură asigurată').getByRole('option');
  await expect(options).toHaveText(['Alege', ...Object.values(insurable)]);
  await expect(options).toHaveCount(1 + 9);
  await expect(options.filter({ hasText: uncultivated })).toHaveCount(0);
});

test('a farmer reads the policy of an own parcel and cannot change it', async ({ page }) => {
  await switchAccount(page, 'user-farmer');
  await openInsurance(page, '019');
  await expect(values(page)).toHaveCount(VALID_SHOWN.length);
  await expect(values(page).first()).toHaveText('Asigurată');
  await expect(insuranceTab(page).getByRole('button')).toHaveCount(0);

  await openInsurance(page, '020');
  await expect(values(page)).toHaveText(['Neasigurată']);
  await expect(insuranceTab(page)).toContainText(NONE);
  await expect(insuranceTab(page).getByRole('button')).toHaveCount(0);
});

test('a deletion keeps the policy until it is confirmed, then every view follows', async ({
  page,
}) => {
  await expectInsuredToGrow(page, -INSURED_HA, async () => {
    await openInsurance(page, INSURED);
    const before = await values(page).allTextContents();
    await button(page, 'Șterge').click();
    await expect(deleteQuestion(page)).toContainText(`${before[2] ?? ''}, ${before[3] ?? ''}`);
    await deleteQuestion(page).getByRole('button', { name: 'Renunță' }).click();
    await expect(deleteQuestion(page)).toBeHidden();
    await expect(values(page)).toHaveText(before);

    await button(page, 'Șterge').click();
    await deleteQuestion(page).getByRole('button', { name: 'Șterge' }).click();
    await expect(deleteQuestion(page)).toBeHidden();
    await expect(values(page)).toHaveText(['Neasigurată']);
    await expect(insuranceTab(page)).toContainText(NONE);
    await expectStatusEverywhere(page, INSURED, 'uninsured');
  });
});

test.describe('an open form', () => {
  test('disables the edit and the deletion until save or cancel', async ({ page }) => {
    await openInsurance(page, INSURED);
    const others = [button(page, 'Modifică'), button(page, 'Șterge')];
    for (const close of ['Renunță', 'Salvează']) {
      for (const control of others) await expect(control).toBeEnabled();
      await button(page, 'Modifică').click();
      for (const control of others) await expect(control).toBeDisabled();
      await button(page, close).click();
    }
    for (const control of others) await expect(control).toBeEnabled();
  });

  test('disables "Adaugă" for a parcel without a policy until cancel', async ({ page }) => {
    await openInsurance(page, UNINSURED);
    await button(page, 'Adaugă').click();
    await expect(button(page, 'Adaugă')).toBeDisabled();
    await button(page, 'Renunță').click();
    await expect(button(page, 'Adaugă')).toBeEnabled();
  });
});

test('the details screen shows the same policy and controls', async ({ page }) => {
  await openInsurance(page, INSURED);
  const before = await values(page).allTextContents();
  await openScreen(page, 'Detalii parcelă');
  await tab(page, 'Asigurare').click();
  await expect(values(page)).toHaveText(before);
  await expect(button(page, 'Șterge')).toBeEnabled();

  await button(page, 'Modifică').click();
  await fillForm(page, { provider: 'Asigurător nou' });
  await save(page);
  await expect(values(page)).toHaveText(before.with(3, 'Asigurător nou'));
});

test.describe('unsaved input', () => {
  test('is kept when the question before another parcel is cancelled', async ({ page }) => {
    await openInsurance(page, INSURED);
    await button(page, 'Modifică').click();
    await fillForm(page, { provider: 'Nesalvat' });

    await selectRow(page, OTHER_PARCEL);
    await unsavedQuestion(page).getByRole('button', { name: 'Renunță' }).click();
    await expect(unsavedQuestion(page)).toBeHidden();
    await expect(field(page, 'Asigurător')).toHaveValue('Nesalvat');
  });

  test('is gone after a save, so nothing asks', async ({ page }) => {
    await openInsurance(page, UNINSURED);
    await addPolicy(page);
    await selectRow(page, OTHER_PARCEL);
    await expect(parcelSummary(page).first()).toHaveText(OTHER_PARCEL);
    await expect(unsavedQuestion(page)).toBeHidden();
  });
});
