import { expect, test, type Page } from '@playwright/test';
import { generateSeed } from '@/data/generateSeed';
import { today } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import { STORAGE_KEY, STORE_VERSION } from '@/store/createAppStore';
import { openMap, parcelSummary, stubTiles, switchAccount, tableRow } from './support/map';

const TODAY = today();
/** The same demo data as the application has today. */
const DATA = generateSeed({ referenceDate: TODAY });

const NONE = 'Parcela nu are nicio observație înregistrată.';
const TEXT_MISSING = 'Completează textul.';
const LABELS = [
  'teren',
  'răsărire',
  'buruieni',
  'animale sălbatice',
  'exces de apă',
  'boli și dăunători',
  'secetă',
  'grindină',
  'îngheț',
];
const COMPANY_USER = 'Mihai Agro Farm (demo)';

const tab = (page: Page) =>
  page.getByRole('main').getByRole('tab', { name: 'Observații', exact: true });
const observationsTab = (page: Page) =>
  page.getByRole('main').getByRole('tabpanel', { name: 'Observații', exact: true });
const textField = (page: Page) => observationsTab(page).getByLabel('Text', { exact: true });
const labelBoxes = (page: Page) =>
  observationsTab(page).getByRole('group', { name: 'Etichete' }).getByRole('checkbox');
const labelBox = (page: Page, name: string) =>
  observationsTab(page).getByRole('checkbox', { name, exact: true });
const button = (page: Page, name: string) =>
  observationsTab(page).getByRole('button', { name, exact: true });
const question = (page: Page) =>
  page.getByRole('dialog', { name: 'Continui fără salvare?', exact: true });

async function openScreen(page: Page, name: string) {
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  await nav.getByRole('link', { name, exact: true }).click();
}

async function openObservations(page: Page, number: string) {
  await tableRow(page, number).getByRole('button').click();
  await expect(parcelSummary(page).first()).toHaveText(number);
  await tab(page).click();
}

/** Opens the observations of a parcel as the company user, who has the parcels 016 and 017. */
async function openAsCompany(page: Page, number: string) {
  await openMap(page);
  await switchAccount(page, 'user-company');
  await openObservations(page, number);
}

/** Adds an observation with the form. A saved form closes. */
async function addObservation(page: Page, text: string, labels: string[] = []) {
  await button(page, 'Adaugă').click();
  await textField(page).fill(text);
  for (const label of labels) await labelBox(page, label).check();
  await button(page, 'Salvează').click();
  await expect(button(page, 'Salvează')).toHaveCount(0);
}

/** The listed observations from top to bottom, each as its lines of text. */
async function expectObservations(page: Page, expected: string[][]) {
  await expect
    .poll(async () => {
      const items = await observationsTab(page).getByRole('listitem').all();
      return Promise.all(items.map((item) => item.getByRole('paragraph').allTextContents()));
    })
    .toEqual(expected);
}

/** The one observation of this parcel in the demo data, as the list shows it. */
function demoLines(parcelId: string) {
  const found = DATA.observations.find((observation) => observation.parcelId === parcelId);
  if (!found) throw new Error(`No observation for ${parcelId}`);
  return [found.text, `${formatDate(found.recordedOn)}, Ana Broker (demo)`, 'Etichete: teren'];
}

/** An observation that the company user added today, as the list shows it. */
const addedLines = (text: string, ...labels: string[]) => [
  text,
  `${formatDate(TODAY)}, ${COMPANY_USER}`,
  ...labels,
];

async function expectDashboard(page: Page) {
  await expect(page.getByRole('heading', { name: 'Panou general', level: 1 })).toBeVisible();
  await expect(question(page)).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
});

test('added observations are listed above the older one with every field, also after a reload', async ({
  page,
}) => {
  await openAsCompany(page, '016');
  await expectObservations(page, [demoLines('parcel-016')]);

  // Selected in another order than the list of labels.
  await addObservation(page, 'Prima de azi', ['secetă', 'buruieni']);
  await addObservation(page, 'A doua de azi');
  const expected = [
    addedLines('A doua de azi'),
    addedLines('Prima de azi', 'Etichete: buruieni, secetă'),
    demoLines('parcel-016'),
  ];
  await expectObservations(page, expected);

  await page.reload();
  await openObservations(page, '016');
  await expectObservations(page, expected);
});

test('a parcel without observations says so, until one is added', async ({ page }) => {
  await openAsCompany(page, '017');
  await expect(observationsTab(page)).toContainText(NONE);
  await expectObservations(page, []);
  await addObservation(page, 'Prima');
  await expectObservations(page, [addedLines('Prima')]);
  await expect(observationsTab(page)).not.toContainText(NONE);
});

test('the form opens empty and offers the nine labels', async ({ page }) => {
  await openAsCompany(page, '016');
  await button(page, 'Adaugă').click();
  await expect(textField(page)).toHaveValue('');
  await expect(labelBoxes(page)).toHaveCount(LABELS.length);
  for (const [index, label] of LABELS.entries()) {
    await expect(labelBoxes(page).nth(index)).toHaveAccessibleName(label);
    await expect(labelBoxes(page).nth(index)).not.toBeChecked();
  }
});

test('an observation of another user shows the name of its author', async ({ page }) => {
  await openMap(page);
  await switchAccount(page, 'user-farmer');
  await openObservations(page, '019');
  await expectObservations(page, [demoLines('parcel-019')]);
});

test('a missing text shows a message at the field and saves nothing', async ({ page }) => {
  await openAsCompany(page, '016');
  for (const text of ['', '   ']) {
    await button(page, 'Adaugă').click();
    await textField(page).fill(text);
    await button(page, 'Salvează').click();
    await expect(textField(page)).toHaveAccessibleDescription(TEXT_MISSING);
    await expect(observationsTab(page).getByText(TEXT_MISSING)).toBeVisible();
    await expectObservations(page, [demoLines('parcel-016')]);
    await button(page, 'Renunță').click();
  }
});

test('a user without the permission reads the observations and cannot add one', async ({
  page,
}) => {
  const data = {
    ...DATA,
    users: DATA.users.map((user) => ({
      ...user,
      permissions: user.permissions.filter((permission) => permission !== 'parcels.editRecords'),
    })),
  };
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
    STORAGE_KEY,
    JSON.stringify({ state: { data, currentUserId: 'user-farmer' }, version: STORE_VERSION }),
  ] as const);
  await openMap(page);
  await openObservations(page, '019');
  await expectObservations(page, [demoLines('parcel-019')]);
  await expect(observationsTab(page).getByRole('button')).toHaveCount(0);
  await expect(observationsTab(page).locator('form')).toHaveCount(0);
});

test('the details screen shows the same observations and form', async ({ page }) => {
  await openAsCompany(page, '016');
  await openScreen(page, 'Detalii parcelă');
  await tab(page).click();
  await expectObservations(page, [demoLines('parcel-016')]);
  await addObservation(page, 'Din ecranul de detalii', ['teren']);
  await expectObservations(page, [
    addedLines('Din ecranul de detalii', 'Etichete: teren'),
    demoLines('parcel-016'),
  ]);
});

test.describe('unsaved input', () => {
  test('of only a text is kept when the question is cancelled', async ({ page }) => {
    await openAsCompany(page, '016');
    await button(page, 'Adaugă').click();
    await textField(page).fill('Nesalvat');
    await openScreen(page, 'Panou general');
    await question(page).getByRole('button', { name: 'Renunță' }).click();
    await expect(question(page)).toBeHidden();
    await expect(textField(page)).toHaveValue('Nesalvat');
  });

  test('of only a label is kept when the question is cancelled', async ({ page }) => {
    await openAsCompany(page, '016');
    await button(page, 'Adaugă').click();
    await labelBox(page, 'grindină').check();
    await openScreen(page, 'Panou general');
    await question(page).getByRole('button', { name: 'Renunță' }).click();
    await expect(question(page)).toBeHidden();
    await expect(labelBox(page, 'grindină')).toBeChecked();
  });

  test('is gone after a save, so nothing asks', async ({ page }) => {
    await openAsCompany(page, '016');
    await addObservation(page, 'Salvat', ['teren']);
    await expect(button(page, 'Adaugă')).toBeEnabled();
    await openScreen(page, 'Panou general');
    await expectDashboard(page);
  });

  test('is discarded by "Renunță" without a question, and "Adaugă" works again', async ({
    page,
  }) => {
    await openAsCompany(page, '016');
    await button(page, 'Adaugă').click();
    await expect(button(page, 'Adaugă')).toBeDisabled();
    await textField(page).fill('Nesalvat');
    await button(page, 'Renunță').click();
    await expect(question(page)).toBeHidden();
    await expectObservations(page, [demoLines('parcel-016')]);

    await button(page, 'Adaugă').click();
    await expect(textField(page)).toHaveValue('');
    await button(page, 'Renunță').click();
    await openScreen(page, 'Panou general');
    await expectDashboard(page);
  });
});
