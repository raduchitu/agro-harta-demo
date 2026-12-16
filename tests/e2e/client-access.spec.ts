/** Story 4.2: RO identifiers, the users assigned to a client, and the access of each user. */
import { expect, test, type Page } from '@playwright/test';
import {
  ALL_ROWS,
  branch,
  expectError,
  expectRows,
  expectSaved,
  form,
  hierarchy,
  openScreen,
  row,
  storedData,
  submit,
  toggle,
} from './support/clients';
import {
  client,
  panel,
  parcelCount,
  parcelSummary,
  stubTiles,
  switchAccount,
  tableRows,
} from './support/map';

const HOLDING = 'Agro Group Câmpia (demo)';
const COMPANY = 'Agro Farm SRL (demo)';
const OTHER_COMPANY = 'Terra Dobrogea SRL (demo)';
const FARMER = 'Maria Ionescu (demo)';
const ADMIN_USER = 'Ana Broker (demo)';
const COMPANY_USER = 'Mihai Agro Farm (demo)';
const FARMER_USER = 'Ion Popescu (demo)';
const ALL_CLIENTS = 'Toți clienții';

const MANAGE_CLIENTS = 'Administrează clienții și codurile RO';
const MANAGE_USERS = 'Administrează accesul utilizatorilor';
const IMPORT = 'Importă fișiere SHP';
const EDIT_BOUNDARIES = 'Modifică contururile parcelelor';
const EDIT_RECORDS = 'Modifică culturi, tratamente și observații';
const EDIT_POLICIES = 'Modifică polițele de asigurare';

const NEEDS_ALL_CLIENTS =
  'Cine administrează clienții sau accesul utilizatorilor are nevoie de acces la toți clienții.';
const LAST_ADMINISTRATOR =
  'Cel puțin un utilizator trebuie să poată administra accesul utilizatorilor.';

const roButton = (page: Page, name: string) =>
  hierarchy(page).getByRole('button', { name: `Adaugă cod RO: ${name}`, exact: true });
const roField = (page: Page) => form(page).getByRole('textbox', { name: 'Cod RO', exact: true });

const userList = (page: Page) => page.getByRole('list', { name: 'Utilizatori', exact: true });
const accessButton = (page: Page, user: string) =>
  userList(page).getByRole('button', { name: `Modifică accesul: ${user}`, exact: true });
const checkbox = (page: Page, name: string) =>
  form(page).getByRole('checkbox', { name, exact: true });
/** The labels of the ticked checkboxes in the access form. */
const ticked = (page: Page) =>
  form(page)
    .locator('label')
    .filter({ has: page.locator(':checked') });
const refusal = (page: Page) => form(page).getByRole('alert');
const importLink = (page: Page) => page.getByRole('link', { name: 'Import SHP' });

async function addRoCode(page: Page, name: string, code: string) {
  await roButton(page, name).click();
  await roField(page).fill(code);
  await expectSaved(page);
}

/** Clicks these checkboxes in the access form of the user, and saves. */
async function changeAccess(page: Page, user: string, changed: string[]) {
  await accessButton(page, user).click();
  for (const name of changed) await checkbox(page, name).click();
  await expectSaved(page);
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
  await page.goto('/clienti');
  await expect(hierarchy(page)).toBeVisible();
});

test('a new RO code shows under its company or farmer, also in the tree of the map', async ({
  page,
}) => {
  await addRoCode(page, COMPANY, 'RO900000099');
  await expect(roButton(page, COMPANY)).toBeFocused();
  await addRoCode(page, FARMER, 'RO900000098');
  const rows = [
    ...ALL_ROWS.slice(0, 4),
    'RO900000099 | 0 parcele',
    ...ALL_ROWS.slice(4, 15),
    'RO900000098 | 0 parcele',
    ...ALL_ROWS.slice(15),
  ];
  await expectRows(page, rows);
  await page.reload();
  await expectRows(page, rows);

  await openScreen(page, 'Hartă');
  for (const [owner, code] of [
    [COMPANY, 'RO900000099'],
    [FARMER, 'RO900000098'],
  ] as const) {
    await expect(client(page, code)).toHaveAccessibleName(`${code}, 0 parcele`);
    await expect(client(page, owner).locator('../..')).toContainText(code);
  }
});

test('a collapsed client opens and shows its new code, which is corrected', async ({ page }) => {
  await toggle(page, COMPANY).click();
  await expect(toggle(page, COMPANY)).toHaveAttribute('aria-expanded', 'false');
  await addRoCode(page, COMPANY, ' ro900000099 ');
  await expect(toggle(page, COMPANY)).toHaveAttribute('aria-expanded', 'true');
  await expect(row(page, 'RO900000099')).toBeVisible();
  await expect(branch(page, COMPANY)).toContainText('RO900000099');
  expect(await storedData(page)).toContain('\\"code\\":\\"RO900000099\\"');
});

test('the form refuses a code that exists or has another format, until it is corrected', async ({
  page,
}) => {
  const invalid = 'Scrie RO și nouă cifre, de exemplu RO900000099.';
  const taken = 'Codul RO este deja înregistrat.';
  await addRoCode(page, COMPANY, 'RO900000099');
  const before = await storedData(page);

  for (const [name, code, message] of [
    [FARMER, '', invalid],
    [FARMER, 'RO900000001', taken],
    [FARMER, 'ro900000001', taken],
    [COMPANY, 'RO900000099', taken],
    [FARMER, 'ABC', invalid],
    [FARMER, 'RO90000009', invalid],
    [FARMER, 'RO9000000999', invalid],
  ] as const) {
    await roButton(page, name).click();
    await roField(page).fill(code);
    // No message before the first attempt to save.
    await expectError(roField(page), '');
    await submit(page);
    await expectError(roField(page), message);
    await roField(page).fill('RO900000097');
    await expectError(roField(page), '');
    await page.keyboard.press('Escape');
    await expect(form(page)).toBeHidden();
  }
  expect(await storedData(page)).toBe(before);
});

test('each client names its assigned users, but not those with access to all clients', async ({
  page,
}) => {
  const assigned = (name: string) => row(page, name).getByText('Utilizatori asociați');
  await expect(assigned(COMPANY)).toHaveText(`Utilizatori asociați: ${COMPANY_USER}`);
  for (const name of [HOLDING, OTHER_COMPANY, 'RO900000001']) {
    await expect(assigned(name)).toHaveCount(0);
  }
  await changeAccess(page, FARMER_USER, [COMPANY]);
  await expect(assigned(COMPANY)).toHaveText(
    `Utilizatori asociați: ${COMPANY_USER}, ${FARMER_USER}`,
  );

  await switchAccount(page, 'user-company');
  await expect(assigned(COMPANY)).toHaveText(
    `Utilizatori asociați: ${COMPANY_USER}, ${FARMER_USER}`,
  );
  await expect(assigned(HOLDING)).toHaveCount(0);
});

test('only an administrator sees the users and the controls for access and RO codes', async ({
  page,
}) => {
  await expect(userList(page).getByRole('listitem').getByRole('paragraph')).toHaveText([
    ADMIN_USER,
    'Administrator',
    COMPANY_USER,
    'Utilizator companie',
    FARMER_USER,
    'Fermier',
  ]);
  for (const user of [ADMIN_USER, COMPANY_USER, FARMER_USER]) {
    await expect(accessButton(page, user)).toBeVisible();
  }
  for (const userId of ['user-company', 'user-farmer']) {
    await switchAccount(page, userId);
    await expect(hierarchy(page)).toBeVisible();
    await expect(userList(page)).toHaveCount(0);
    await expect(
      page.getByRole('main').getByRole('button', { name: /accesul|cod RO/ }),
    ).toHaveCount(0);
  }
});

test('the access form offers all clients, each client and the six permissions', async ({
  page,
}) => {
  const permissions = [
    MANAGE_CLIENTS,
    MANAGE_USERS,
    IMPORT,
    EDIT_BOUNDARIES,
    EDIT_RECORDS,
    EDIT_POLICIES,
  ];
  await accessButton(page, COMPANY_USER).click();
  await expect(form(page)).toHaveAccessibleName(`Modifică accesul: ${COMPANY_USER}`);
  await expect(form(page).locator('label')).toHaveText([
    ALL_CLIENTS,
    COMPANY,
    'Green Fields SRL (demo)',
    OTHER_COMPANY,
    'Teleorman Cereale SRL (demo)',
    'Ion Popescu (demo), CNP DEMO-1001',
    'Maria Ionescu (demo), CNP DEMO-1002',
    'Vasile Dumitru (demo), CNP DEMO-1003',
    ...permissions,
  ]);
  await expect(ticked(page)).toHaveText([COMPANY, IMPORT, EDIT_BOUNDARIES, EDIT_RECORDS]);
  await checkbox(page, ALL_CLIENTS).check();
  await expect(form(page).locator('label')).toHaveText([ALL_CLIENTS, ...permissions]);
  // The list comes back as it was.
  await checkbox(page, ALL_CLIENTS).uncheck();
  await expect(ticked(page)).toHaveText([COMPANY, IMPORT, EDIT_BOUNDARIES, EDIT_RECORDS]);
});

test('the access form tells two farmers with the same name apart by the CNP', async ({ page }) => {
  await page.getByRole('button', { name: 'Adaugă fermier' }).click();
  await form(page).getByRole('textbox', { name: 'Nume' }).fill(FARMER);
  await form(page).getByRole('textbox', { name: 'CNP' }).fill('DEMO-1099');
  await form(page).getByRole('combobox', { name: 'Județ' }).selectOption('Ilfov');
  await expectSaved(page);
  await accessButton(page, COMPANY_USER).click();
  await expect(checkbox(page, `${FARMER}, CNP DEMO-1002`)).toBeVisible();
  await expect(checkbox(page, `${FARMER}, CNP DEMO-1099`)).toBeVisible();
});

test('a user with a second company sees both, also after a reload', async ({ page }) => {
  await changeAccess(page, COMPANY_USER, [OTHER_COMPANY]);
  await switchAccount(page, 'user-company');
  const rows = [
    'Agro Group Câmpia (demo) | 10 parcele',
    ...ALL_ROWS.slice(1, 4),
    'Dobrogea Agri Holding (demo) | 7 parcele',
    ALL_ROWS[7]?.replace(' | 7', ` | Utilizatori asociați: ${COMPANY_USER} | 7`) ?? '',
    ...ALL_ROWS.slice(8, 9),
  ];
  await expectRows(page, rows);
  await page.reload();
  await expectRows(page, rows);
  await expect(branch(page, HOLDING)).toContainText(COMPANY);
  await expect(branch(page, 'Dobrogea Agri Holding (demo)')).toContainText(OTHER_COMPANY);
  await openScreen(page, 'Hartă');
  await expect(parcelCount(page)).toHaveText('17 parcele vizibile');
});

test('a user without the import permission cannot open the import', async ({ page }) => {
  await changeAccess(page, COMPANY_USER, [IMPORT]);
  await switchAccount(page, 'user-company');
  await expect(importLink(page)).toHaveCount(0);
  await page.goto('/import');
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { name: 'Panou general' })).toBeVisible();
});

test('a change of the own permissions applies without a switch', async ({ page }) => {
  const policyButtons = page
    .getByRole('tabpanel', { name: 'Asigurare', exact: true })
    .getByRole('button');
  const openPolicy = async (number: string) => {
    await openScreen(page, 'Hartă');
    await tableRows(page).getByRole('button', { name: number, exact: true }).click();
    await page.getByRole('tab', { name: 'Asigurare', exact: true }).click();
    await expect(page.getByRole('tabpanel', { name: 'Asigurare', exact: true })).toBeVisible();
  };
  // In the demo data, 001 has a policy and 002 has none.
  await openPolicy('001');
  await expect(policyButtons).toHaveText(['Modifică', 'Șterge']);
  await openPolicy('002');
  await expect(policyButtons).toHaveText(['Adaugă']);

  await openScreen(page, 'Clienți');
  await changeAccess(page, ADMIN_USER, [EDIT_POLICIES]);
  for (const number of ['001', '002']) {
    await openPolicy(number);
    await expect(policyButtons).toHaveCount(0);
  }
});

test('an administrator who limits the own access loses the hidden filter and parcel', async ({
  page,
}) => {
  await changeAccess(page, COMPANY_USER, [ALL_CLIENTS, MANAGE_USERS]);
  await openScreen(page, 'Hartă');
  await client(page, OTHER_COMPANY).click();
  await expect(tableRows(page)).toHaveCount(7);
  await tableRows(page).first().getByRole('button').click();
  await expect(parcelSummary(page).nth(1)).toHaveText(OTHER_COMPANY);

  await openScreen(page, 'Clienți');
  await changeAccess(page, ADMIN_USER, [ALL_CLIENTS, COMPANY, MANAGE_CLIENTS, MANAGE_USERS]);
  await expect(userList(page)).toHaveCount(0);
  await expectRows(page, [
    'Agro Group Câmpia (demo) | 10 parcele',
    // The company user now has access to all clients, so the administrator is the only one here.
    ALL_ROWS[1]?.replace(COMPANY_USER, ADMIN_USER) ?? '',
    ...ALL_ROWS.slice(2, 4),
  ]);

  await openScreen(page, 'Hartă');
  await expect(parcelCount(page)).toHaveText('10 parcele vizibile');
  await expect(tableRows(page)).toHaveCount(10);
  await expect(page.getByRole('button', { name: 'Șterge filtrul' })).toHaveCount(0);
  await expect(hierarchy(page).locator('[aria-current=true]')).toHaveCount(0);
  await expect(panel(page, 'Detalii')).toContainText('Selectează o parcelă');
});

test('a user without clients reads so on the clients screen, and every screen opens', async ({
  page,
}) => {
  const failures: string[] = [];
  page.on('pageerror', ({ message }) => failures.push(message));

  await changeAccess(page, COMPANY_USER, [COMPANY]);
  await switchAccount(page, 'user-company');
  await expect(page.getByText('Niciun client asociat')).toBeVisible();
  await expect(hierarchy(page)).toHaveCount(0);

  await openScreen(page, 'Hartă');
  await expect(parcelCount(page)).toHaveText('0 parcele vizibile');
  await expect(tableRows(page).getByRole('button')).toHaveCount(0);
  for (const name of ['Panou general', 'Import SHP', 'Detalii parcelă', 'Asigurări'] as const) {
    await openScreen(page, name);
    await expect(page.getByRole('main').getByRole('heading', { name, level: 1 })).toBeVisible();
  }
  expect(failures).toEqual([]);
});

test('the form keeps the last administrator, and says so until the next change', async ({
  page,
}) => {
  const before = await storedData(page);
  await accessButton(page, ADMIN_USER).click();
  await checkbox(page, MANAGE_USERS).uncheck();
  await submit(page);
  await expect(refusal(page)).toHaveText(LAST_ADMINISTRATOR);
  await checkbox(page, MANAGE_CLIENTS).uncheck();
  await expect(refusal(page)).toHaveCount(0);
  await checkbox(page, ALL_CLIENTS).uncheck();
  await checkbox(page, COMPANY).check();
  await submit(page);
  await expect(refusal(page)).toHaveText(LAST_ADMINISTRATOR);
  expect(await storedData(page)).toBe(before);
});

test('a user who manages clients or users needs access to all clients', async ({ page }) => {
  const before = await storedData(page);
  await accessButton(page, ADMIN_USER).click();
  await checkbox(page, ALL_CLIENTS).uncheck();
  await checkbox(page, COMPANY).check();
  await submit(page);
  await expect(refusal(page)).toHaveText(NEEDS_ALL_CLIENTS);
  await page.keyboard.press('Escape');

  await accessButton(page, COMPANY_USER).click();
  await checkbox(page, MANAGE_CLIENTS).check();
  await submit(page);
  await expect(refusal(page)).toHaveText(NEEDS_ALL_CLIENTS);
  expect(await storedData(page)).toBe(before);
  await checkbox(page, ALL_CLIENTS).check();
  await expect(refusal(page)).toHaveCount(0);
  await expectSaved(page);

  await switchAccount(page, 'user-company');
  await expect(userList(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Adaugă holding' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Modifică: / })).toHaveCount(9);
  await addRoCode(page, OTHER_COMPANY, 'RO900000099');
  await expect(branch(page, OTHER_COMPANY)).toContainText('RO900000099');
});

for (const [way, cancel] of [
  ['"Renunță"', (page: Page) => form(page).getByRole('button', { name: 'Renunță' }).click()],
  ['Escape', (page: Page) => page.keyboard.press('Escape')],
] as const) {
  test(`${way} discards the access, and the form opens with the stored one`, async ({ page }) => {
    const before = await storedData(page);
    await accessButton(page, COMPANY_USER).click();
    for (const name of [COMPANY, OTHER_COMPANY, IMPORT, EDIT_POLICIES]) {
      await checkbox(page, name).click();
    }
    await expect(ticked(page)).toHaveText([
      OTHER_COMPANY,
      EDIT_BOUNDARIES,
      EDIT_RECORDS,
      EDIT_POLICIES,
    ]);
    await cancel(page);
    await expect(form(page)).toBeHidden();
    await expect(accessButton(page, COMPANY_USER)).toBeFocused();
    expect(await storedData(page)).toBe(before);

    await accessButton(page, COMPANY_USER).click();
    await expect(ticked(page)).toHaveText([COMPANY, IMPORT, EDIT_BOUNDARIES, EDIT_RECORDS]);
  });
}
