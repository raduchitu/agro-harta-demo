import { expect, test, type Page } from '@playwright/test';
import { generateSeed } from '@/data/generateSeed';
import type { DemoData, Treatment } from '@/domain/types';
import { today } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import { STORAGE_KEY, STORE_VERSION } from '@/store/createAppStore';
import { openMap, parcelSummary, stubTiles, switchAccount, tableRow } from './support/map';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Calendar days are counted in UTC, so a change of the clock cannot skip one. */
const dayFromToday = (days: number) =>
  new Date(Date.parse(today()) + days * DAY_MS).toISOString().slice(0, 10);
const TODAY = today();
const YESTERDAY = dayFromToday(-1);
const TOMORROW = dayFromToday(1);

const NONE = 'Parcela nu are niciun tratament înregistrat.';
/** In the demo data, parcel 016 of the company user has no treatment. */
const PARCEL_ID = 'parcel-016';
const PARCEL = '016';
const OTHER_PARCEL = '017';

const tab = (page: Page, name: string) =>
  page.getByRole('main').getByRole('tab', { name, exact: true });
const tabPanel = (page: Page, name: string) =>
  page.getByRole('main').getByRole('tabpanel', { name, exact: true });
const treatmentsTab = (page: Page) => tabPanel(page, 'Tratamente');
const field = (page: Page, name: string) => treatmentsTab(page).getByLabel(name, { exact: true });
const button = (page: Page, name: string) =>
  treatmentsTab(page).getByRole('button', { name, exact: true });
const editButton = (page: Page, name: string, date = TODAY) =>
  button(page, `Modifică: ${name}, ${formatDate(date)}`);
const deleteButton = (page: Page, name: string, date = TODAY) =>
  button(page, `Șterge: ${name}, ${formatDate(date)}`);
const errors = (page: Page) => treatmentsTab(page).locator('form').getByRole('paragraph');
const unsavedQuestion = (page: Page) =>
  page.getByRole('dialog', { name: 'Continui fără salvare?', exact: true });
const deleteQuestion = (page: Page) =>
  page.getByRole('dialog', { name: 'Ștergi tratamentul?', exact: true });
const selectRow = (page: Page, number: string) =>
  tableRow(page, number).getByRole('button').click();

async function openTreatments(page: Page, number: string) {
  await selectRow(page, number);
  await expect(parcelSummary(page).first()).toHaveText(number);
  await tab(page, 'Tratamente').click();
}

interface FormInput {
  name?: string;
  category?: string;
  date?: string;
  dosage?: string;
  notes?: string;
}

async function fillForm(page: Page, { name, category, date, dosage, notes }: FormInput) {
  if (name !== undefined) await field(page, 'Denumire').fill(name);
  if (category !== undefined) await field(page, 'Categorie').selectOption(category);
  if (date !== undefined) await field(page, 'Data aplicării').fill(date);
  if (dosage !== undefined) await field(page, 'Doză').fill(dosage);
  if (notes !== undefined) await field(page, 'Note').fill(notes);
}

/** Saves the open form. A saved form closes. */
async function save(page: Page) {
  await button(page, 'Salvează').click();
  await expect(button(page, 'Salvează')).toHaveCount(0);
}

async function addTreatment(page: Page, input: FormInput) {
  await button(page, 'Adaugă').click();
  await fillForm(page, { category: 'Fungicid', date: TODAY, dosage: '1 l/ha', ...input });
  await save(page);
}

/** The listed treatments from top to bottom, each as its lines of text. */
async function expectTreatments(page: Page, expected: string[][]) {
  await expect
    .poll(async () => {
      const items = await treatmentsTab(page).getByRole('listitem').all();
      return Promise.all(items.map((item) => item.getByRole('paragraph').allTextContents()));
    })
    .toEqual(expected);
}

const treatment = (values: Partial<Treatment>): Treatment => ({
  id: 'treatment-first',
  parcelId: PARCEL_ID,
  name: 'Primul',
  category: 'fungicide',
  appliedOn: TODAY,
  dosage: '1 l/ha',
  notes: '',
  ...values,
});
const FIRST = treatment({});
const SECOND = treatment({ id: 'treatment-second', name: 'Al doilea' });
/** A fungicide of today, as the list shows it. */
const lines = (name: string, dosage = '1 l/ha') => [
  name,
  `Fungicid, ${formatDate(TODAY)}`,
  `Doză: ${dosage}`,
];

/** Opens the map with changed demo data. The data is stored before the first load only. */
async function openMapWith(
  page: Page,
  currentUserId: string,
  change: (data: DemoData) => Partial<DemoData>,
) {
  const seed = generateSeed({ referenceDate: TODAY });
  const data: DemoData = { ...seed, ...change(seed) };
  await page.addInitScript(
    ([key, value]) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    },
    [
      STORAGE_KEY,
      JSON.stringify({ state: { data, currentUserId }, version: STORE_VERSION }),
    ] as const,
  );
  await openMap(page);
}

/** Opens the treatments of parcel 016, which then has only the given ones. */
async function openWith(page: Page, ...treatments: Treatment[]) {
  await openMapWith(page, 'user-company', (data) => ({
    treatments: [...data.treatments, ...treatments],
  }));
  await openTreatments(page, PARCEL);
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
});

test('added treatments are listed newest first with every field, also after a reload', async ({
  page,
}) => {
  await openMap(page);
  await switchAccount(page, 'user-company');
  await openTreatments(page, PARCEL);
  await expect(treatmentsTab(page)).toContainText(NONE);
  await expectTreatments(page, []);

  await addTreatment(page, {
    name: 'Fungicid test',
    category: 'Fungicid',
    date: TODAY,
    dosage: '0,8 l/ha',
    notes: 'Dimineața, fără vânt',
  });
  await addTreatment(page, {
    name: 'Azotat test',
    category: 'Îngrășământ',
    date: YESTERDAY,
    dosage: '200 kg/ha',
    notes: 'Înainte de ploaie',
  });
  const expected = [
    ['Fungicid test', `Fungicid, ${formatDate(TODAY)}`, 'Doză: 0,8 l/ha', 'Dimineața, fără vânt'],
    [
      'Azotat test',
      `Îngrășământ, ${formatDate(YESTERDAY)}`,
      'Doză: 200 kg/ha',
      'Înainte de ploaie',
    ],
  ];
  await expectTreatments(page, expected);
  await expect(treatmentsTab(page)).not.toContainText(NONE);

  await page.reload();
  await openTreatments(page, PARCEL);
  await expectTreatments(page, expected);
});

test('a treatment dated tomorrow is saved and listed first', async ({ page }) => {
  await openWith(page, FIRST);
  await addTreatment(page, { name: 'De mâine', date: TOMORROW });
  await expectTreatments(page, [
    ['De mâine', `Fungicid, ${formatDate(TOMORROW)}`, 'Doză: 1 l/ha'],
    lines('Primul'),
  ]);
});

test('of one day, the treatment added last is first, also after an edit of the other one', async ({
  page,
}) => {
  await openWith(page);
  await addTreatment(page, { name: 'Primul' });
  await addTreatment(page, { name: 'Al doilea' });
  await expectTreatments(page, [lines('Al doilea'), lines('Primul')]);

  await editButton(page, 'Primul').click();
  await fillForm(page, { dosage: '2 l/ha' });
  await save(page);
  await expectTreatments(page, [lines('Al doilea'), lines('Primul', '2 l/ha')]);
});

test('the form of a saved treatment starts with its values', async ({ page }) => {
  await openWith(page, { ...FIRST, notes: 'Dimineața' });
  await editButton(page, 'Primul').click();
  await expect(field(page, 'Denumire')).toHaveValue('Primul');
  await expect(field(page, 'Categorie')).toHaveValue('fungicide');
  await expect(field(page, 'Data aplicării')).toHaveValue(TODAY);
  await expect(field(page, 'Doză')).toHaveValue('1 l/ha');
  await expect(field(page, 'Note')).toHaveValue('Dimineața');
});

test('a deletion removes only the confirmed treatment, and the last one leaves the "none" text', async ({
  page,
}) => {
  await openWith(page, FIRST, SECOND);
  const both = [lines('Al doilea'), lines('Primul')];
  await expectTreatments(page, both);

  await deleteButton(page, 'Primul').click();
  await expect(deleteQuestion(page)).toContainText(`Primul, ${formatDate(TODAY)}`);
  await deleteQuestion(page).getByRole('button', { name: 'Renunță' }).click();
  await expect(deleteQuestion(page)).toBeHidden();
  await expectTreatments(page, both);

  await deleteButton(page, 'Primul').click();
  await deleteQuestion(page).getByRole('button', { name: 'Șterge' }).click();
  await expect(deleteQuestion(page)).toBeHidden();
  await expectTreatments(page, [lines('Al doilea')]);

  await deleteButton(page, 'Al doilea').click();
  await deleteQuestion(page).getByRole('button', { name: 'Șterge' }).click();
  await expectTreatments(page, []);
  await expect(treatmentsTab(page)).toContainText(NONE);
});

test('missing values show a message at their field and save nothing', async ({ page }) => {
  await openWith(page, FIRST);
  await button(page, 'Adaugă').click();
  await button(page, 'Salvează').click();
  await expect(errors(page)).toHaveText([
    'Completează denumirea.',
    'Alege categoria.',
    'Completează data aplicării.',
    'Completează doza.',
  ]);

  await fillForm(page, { name: '  ', category: 'Fungicid', date: TODAY, dosage: '  ' });
  await button(page, 'Salvează').click();
  await expect(errors(page)).toHaveText(['Completează denumirea.', 'Completează doza.']);
  await expect(field(page, 'Denumire')).toHaveAccessibleDescription('Completează denumirea.');
  await expect(field(page, 'Doză')).toHaveAccessibleDescription('Completează doza.');

  await button(page, 'Renunță').click();
  await expectTreatments(page, [lines('Primul')]);
});

test('a year typed with two digits shows an error at the date and saves nothing', async ({
  page,
}) => {
  await openWith(page, FIRST);
  await button(page, 'Adaugă').click();
  await fillForm(page, {
    name: 'An scurt',
    category: 'Fungicid',
    date: '0026-12-15',
    dosage: '1 l/ha',
  });
  await button(page, 'Salvează').click();
  const message = 'Data aplicării nu poate fi înainte de 01.01.2000.';
  await expect(errors(page)).toHaveText([message]);
  await expect(field(page, 'Data aplicării')).toHaveAccessibleDescription(message);

  await button(page, 'Renunță').click();
  await expectTreatments(page, [lines('Primul')]);
});

test('the date field keeps a typed year to four digits', async ({ page }) => {
  await openWith(page);
  await button(page, 'Adaugă').click();
  // The same day and month, because the language of the computer decides their order in the field.
  await field(page, 'Data aplicării').pressSequentially('121220261');
  await expect(field(page, 'Data aplicării')).toHaveValue(/^\d{4}-12-12$/);
});

test('a user without the permission reads the treatments and cannot change them', async ({
  page,
}) => {
  await openMapWith(page, 'user-farmer', ({ users, treatments }) => ({
    users: users.map((user) => ({
      ...user,
      permissions: user.permissions.filter((permission) => permission !== 'parcels.editRecords'),
    })),
    treatments: [...treatments, treatment({ parcelId: 'parcel-020' })],
  }));
  await openTreatments(page, '020');
  await expectTreatments(page, [lines('Primul')]);
  await expect(treatmentsTab(page).getByRole('button')).toHaveCount(0);
});

test('an open form disables the other controls until save or cancel', async ({ page }) => {
  await openWith(page, FIRST, SECOND);
  const others = [
    button(page, 'Adaugă'),
    ...['Primul', 'Al doilea'].flatMap((name) => [
      editButton(page, name),
      deleteButton(page, name),
    ]),
  ];

  for (const close of ['Renunță', 'Salvează']) {
    for (const control of others) await expect(control).toBeEnabled();
    await editButton(page, 'Primul').click();
    for (const control of others) await expect(control).toBeDisabled();
    await button(page, close).click();
  }
  for (const control of others) await expect(control).toBeEnabled();
});

test('the details screen shows the same treatments and controls', async ({ page }) => {
  await openWith(page, FIRST);
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  await nav.getByRole('link', { name: 'Detalii parcelă', exact: true }).click();
  await tab(page, 'Tratamente').click();
  await expectTreatments(page, [lines('Primul')]);
  await expect(editButton(page, 'Primul')).toBeEnabled();
  await expect(deleteButton(page, 'Primul')).toBeEnabled();

  await addTreatment(page, { name: 'Al doilea' });
  await expectTreatments(page, [lines('Al doilea'), lines('Primul')]);
});

test.describe('unsaved input', () => {
  test('is kept when the question before another parcel is cancelled', async ({ page }) => {
    await openWith(page);
    await button(page, 'Adaugă').click();
    await fillForm(page, { name: 'Nesalvat' });

    await selectRow(page, OTHER_PARCEL);
    await unsavedQuestion(page).getByRole('button', { name: 'Renunță' }).click();
    await expect(unsavedQuestion(page)).toBeHidden();
    await expect(field(page, 'Denumire')).toHaveValue('Nesalvat');
  });

  test('of a crop still asks after the treatment is saved', async ({ page }) => {
    await openWith(page);
    await tab(page, 'Culturi').click();
    const cropsTab = tabPanel(page, 'Culturi');
    await cropsTab.getByRole('button', { name: 'Adaugă', exact: true }).click();
    await cropsTab.getByLabel('Note', { exact: true }).fill('Nesalvat');
    await tab(page, 'Tratamente').click();
    await addTreatment(page, { name: 'Salvat' });

    await selectRow(page, OTHER_PARCEL);
    await expect(unsavedQuestion(page)).toBeVisible();
  });

  test('is gone after a save, so nothing asks', async ({ page }) => {
    await openWith(page);
    await addTreatment(page, { name: 'Salvat' });
    await expectTreatments(page, [lines('Salvat')]);
    await selectRow(page, OTHER_PARCEL);
    await expect(parcelSummary(page).first()).toHaveText(OTHER_PARCEL);
    await expect(unsavedQuestion(page)).toBeHidden();
  });
});
