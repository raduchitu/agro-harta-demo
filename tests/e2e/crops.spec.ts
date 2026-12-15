import { expect, test, type Page } from '@playwright/test';
import { generateSeed } from '@/data/generateSeed';
import { CROP_TYPES, type CropType, type DemoData } from '@/domain/types';
import { today } from '@/lib/dates';
import { parcelStyle } from '@/map/layers/cropStyle';
import { BLOCK_STYLE } from '@/map/layers/physicalBlocks';
import { STORAGE_KEY, STORE_VERSION } from '@/store/createAppStore';
import {
  blockDetails,
  blockGeometry,
  blocks,
  box,
  clickMiddle,
  client,
  expectRows,
  fitTo,
  fittedView,
  map,
  openMap,
  panel,
  parcelCount,
  parcelGeometry,
  parcels,
  parcelSummary,
  rowView,
  scale,
  settledMapImage,
  stubTiles,
  switchAccount,
  tableFilter,
  tableRow,
  TILES,
} from './support/map';

const THIS_YEAR = Number(today().slice(0, 4));
const MAIN = 'Cultură principală';
const SECOND = 'Cultură secundară';
/** Parcel 016 of the company user, in the demo data. */
const WHEAT_016 = ['Grâu', `${String(THIS_YEAR)}, ${MAIN}`, '15,40 ha'];
const RAPESEED_016 = ['Rapiță', `${String(THIS_YEAR - 1)}, ${MAIN}`, '15,40 ha'];
/** The column of the crop in the parcel table, and its place in the parcel summary. */
const CROP_COLUMN = 6;
const CROP_IN_SUMMARY = 4;
/** MapLibre rounds each blended layer. */
const COLOUR_TOLERANCE = 3;

const FARMER_RO = 'RO900000006';
const CROPS_OF_FARMER = ['Grâu', 'Porumb', 'Orz'];
const CROPS_OF_DEMO_DATA = [
  'Grâu',
  'Porumb',
  'Floarea-soarelui',
  'Rapiță',
  'Orz',
  'Soia',
  'Lucernă',
];

const details = (page: Page) => panel(page, 'Detalii');
const tab = (page: Page, name: string) =>
  page.getByRole('main').getByRole('tab', { name, exact: true });
const cropsTab = (page: Page) =>
  page.getByRole('main').getByRole('tabpanel', { name: 'Culturi', exact: true });
const field = (page: Page, name: string) => cropsTab(page).getByLabel(name, { exact: true });
const button = (page: Page, name: string) =>
  cropsTab(page).getByRole('button', { name, exact: true });
const editButtons = (page: Page) => cropsTab(page).getByRole('button', { name: /^Modifică: / });
const editButton = (page: Page, crop: string, season: number, kind = MAIN) =>
  button(page, `Modifică: ${crop}, ${String(season)}, ${kind}`);
const legendEntries = (page: Page) =>
  page.getByRole('region', { name: 'Legendă' }).getByRole('listitem');
const question = (page: Page) =>
  page.getByRole('dialog', { name: 'Continui fără salvare?', exact: true });
const treeClearFilter = (page: Page) => page.getByRole('button', { name: 'Șterge filtrul' });
const selectRow = (page: Page, number: string) =>
  tableRow(page, number).getByRole('button').click();

async function openScreen(page: Page, name: string) {
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  await nav.getByRole('link', { name, exact: true }).click();
}

async function openCrops(page: Page, number: string) {
  await selectRow(page, number);
  await expect(parcelSummary(page).first()).toHaveText(number);
  await tab(page, 'Culturi').click();
}

interface FormInput {
  type?: string;
  season?: string;
  kind?: string;
  area?: string;
  notes?: string;
}

async function fillForm(page: Page, { type, season, kind, area, notes }: FormInput) {
  if (type !== undefined) await field(page, 'Cultură').selectOption(type);
  if (season !== undefined) await field(page, 'Sezon (anul recoltei)').fill(season);
  if (kind !== undefined) await field(page, 'Felul culturii').selectOption(kind);
  if (area !== undefined) await field(page, 'Suprafață cultivată (ha)').fill(area);
  if (notes !== undefined) await field(page, 'Note').fill(notes);
}

/** Adds a crop with the form. A saved form closes. */
async function addCrop(page: Page, input: Required<Omit<FormInput, 'notes'>>) {
  await button(page, 'Adaugă').click();
  await fillForm(page, input);
  await button(page, 'Salvează').click();
  await expect(button(page, 'Salvează')).toHaveCount(0);
}

/** The listed crops from top to bottom, each as its lines of text. */
async function expectCrops(page: Page, expected: string[][]) {
  await expect
    .poll(async () => {
      const items = await cropsTab(page).getByRole('listitem').all();
      return Promise.all(items.map((item) => item.getByRole('paragraph').allTextContents()));
    })
    .toEqual(expected);
}

/** The general tab and the table show this current crop. Leaves the crops tab open. */
async function expectCurrentCrop(page: Page, number: string, crop: string) {
  await expect(tableRow(page, number).getByRole('cell').nth(CROP_COLUMN)).toHaveText(crop);
  await tab(page, 'General').click();
  await expect(parcelSummary(page).nth(CROP_IN_SUMMARY)).toHaveText(crop);
  await tab(page, 'Culturi').click();
}

/** The colour in the middle of a parcel, after a click on its row moved the map there. */
async function colourOnMap(page: Page, number: string): Promise<number[]> {
  const { left, top, right, bottom } = await rowView(page, number)(parcelGeometry(number));
  await settledMapImage(page);
  const clip = {
    x: Math.round((left + right) / 2),
    y: Math.round((top + bottom) / 2),
    width: 1,
    height: 1,
  };
  const png = (await page.screenshot({ clip })).toString('base64');
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const context = new OffscreenCanvas(1, 1).getContext('2d');
    if (!context) throw new Error('No canvas');
    context.drawImage(image, 0, 0);
    return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  }, png);
}

/** The satellite tile under the block and the parcel, each with its fill. */
function blendedColour(crop: CropType | undefined): number[] {
  return [BLOCK_STYLE, parcelStyle(crop)].reduce(
    (under, { fill, fillOpacity }) =>
      under.map((value, channel) => {
        const over = Number.parseInt(fill.slice(1 + 2 * channel, 3 + 2 * channel), 16);
        return over * fillOpacity + value * (1 - fillOpacity);
      }),
    TILES.satellite.colour.split(',').map(Number),
  );
}

async function expectColour(page: Page, number: string, crop: CropType | undefined) {
  const expected = blendedColour(crop);
  await expect
    .poll(async () => {
      const colour = await colourOnMap(page, number);
      return Math.max(...colour.map((value, i) => Math.abs(value - (expected[i] ?? Infinity))));
    })
    .toBeLessThanOrEqual(COLOUR_TOLERANCE);
}

/** Opens the map with changed demo data of today, so that its latest season is this year. */
async function openMapWith(
  page: Page,
  currentUserId: string,
  change: (data: DemoData) => Partial<DemoData>,
) {
  const seed = generateSeed({ referenceDate: today() });
  const data: DemoData = { ...seed, ...change(seed) };
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
    STORAGE_KEY,
    JSON.stringify({ state: { data, currentUserId }, version: STORE_VERSION }),
  ] as const);
  await openMap(page);
}

async function openMapAs(page: Page, userId: string) {
  await openMap(page);
  await switchAccount(page, userId);
}

test.beforeEach(async ({ page }) => {
  await stubTiles(page);
});

test("a new main crop replaces this year's crop everywhere, also after a reload", async ({
  page,
}) => {
  await openMapAs(page, 'user-company');
  await openCrops(page, '016');
  await expectCrops(page, [WHEAT_016, RAPESEED_016]);
  await expectColour(page, '016', 'wheat');

  await addCrop(page, {
    type: 'Rapiță',
    season: String(THIS_YEAR),
    kind: MAIN,
    area: '15,40',
  });
  const replaced = [['Rapiță', `${String(THIS_YEAR)}, ${MAIN}`, '15,40 ha'], RAPESEED_016];
  await expectCrops(page, replaced);
  await expectCurrentCrop(page, '016', 'Rapiță');
  await expectColour(page, '016', 'rapeseed');

  await page.reload();
  await openCrops(page, '016');
  await expectCrops(page, replaced);
  await expectCurrentCrop(page, '016', 'Rapiță');
  await expectColour(page, '016', 'rapeseed');
});

test("a change to last year's crop keeps the current crop", async ({ page }) => {
  await openMapAs(page, 'user-company');
  await openCrops(page, '016');
  await addCrop(page, {
    type: 'Porumb',
    season: String(THIS_YEAR - 1),
    kind: MAIN,
    area: '15,40',
  });
  await expectCrops(page, [WHEAT_016, ['Porumb', `${String(THIS_YEAR - 1)}, ${MAIN}`, '15,40 ha']]);
  await expectCurrentCrop(page, '016', 'Grâu');
  await expectColour(page, '016', 'wheat');
});

test('a second crop becomes the current crop and is listed above the main crop', async ({
  page,
}) => {
  await openMapAs(page, 'user-company');
  await openCrops(page, '016');
  await addCrop(page, {
    type: 'Porumb',
    season: String(THIS_YEAR),
    kind: SECOND,
    area: '15,40',
  });
  await expectCurrentCrop(page, '016', 'Porumb');
  await expectColour(page, '016', 'corn');

  await editButton(page, 'Grâu', THIS_YEAR).click();
  await fillForm(page, { notes: 'Recoltat în iulie' });
  await button(page, 'Salvează').click();
  await expectCrops(page, [
    ['Porumb', `${String(THIS_YEAR)}, ${SECOND}`, '15,40 ha'],
    [...WHEAT_016, 'Recoltat în iulie'],
    RAPESEED_016,
  ]);
  await expectCurrentCrop(page, '016', 'Porumb');
});

test("next year's crop becomes the current crop", async ({ page }) => {
  await openMapAs(page, 'user-company');
  await openCrops(page, '017');
  await expectCurrentCrop(page, '017', 'Floarea-soarelui');
  await addCrop(page, {
    type: 'Grâu',
    season: String(THIS_YEAR + 1),
    kind: MAIN,
    area: '14,93',
  });
  await expectCrops(page, [
    ['Grâu', `${String(THIS_YEAR + 1)}, ${MAIN}`, '14,93 ha'],
    ['Floarea-soarelui', `${String(THIS_YEAR)}, ${MAIN}`, '14,93 ha'],
    ['Floarea-soarelui', `${String(THIS_YEAR - 1)}, ${MAIN}`, '14,93 ha'],
  ]);
  await expectCurrentCrop(page, '017', 'Grâu');
  await expectColour(page, '017', 'wheat');
});

test('a parcel without crops says so and has its own colour and legend entry', async ({ page }) => {
  await openMapWith(page, 'user-company', ({ crops }) => ({
    crops: crops.filter(({ parcelId }) => parcelId !== 'parcel-016'),
  }));
  await openCrops(page, '016');
  await expect(cropsTab(page)).toContainText('Parcela nu are nicio cultură înregistrată.');
  await expect(cropsTab(page).getByRole('listitem')).toHaveCount(0);
  await expectCurrentCrop(page, '016', '–');
  await expectColour(page, '016', undefined);
  await expect(legendEntries(page).last()).toHaveText('Fără cultură');
});

test('the form of a saved crop fixes its season and kind', async ({ page }) => {
  await openMapAs(page, 'user-company');
  await openCrops(page, '016');
  await editButton(page, 'Grâu', THIS_YEAR).click();
  await expect(field(page, 'Cultură')).toHaveValue('wheat');
  await expect(field(page, 'Sezon (anul recoltei)')).toHaveValue(String(THIS_YEAR));
  await expect(field(page, 'Sezon (anul recoltei)')).toBeDisabled();
  await expect(field(page, 'Felul culturii')).toHaveValue('main');
  await expect(field(page, 'Felul culturii')).toBeDisabled();
  await expect(field(page, 'Suprafață cultivată (ha)')).toHaveValue('15,40');
});

test('invalid values show an error at their field and save nothing', async ({ page }) => {
  await openMapAs(page, 'user-company');
  await openCrops(page, '016');
  await button(page, 'Adaugă').click();
  await button(page, 'Salvează').click();

  const errors = cropsTab(page).locator('form').getByRole('paragraph');
  await expect(errors).toHaveText([
    'Alege cultura.',
    'Completează sezonul.',
    'Alege felul culturii.',
    'Completează suprafața cultivată.',
  ]);

  const seasonError = `Sezonul trebuie să fie un an întreg, între 2000 și ${String(THIS_YEAR + 1)}.`;
  await fillForm(page, { type: 'Rapiță', kind: MAIN, area: '15,40' });
  for (const season of ['1999', String(THIS_YEAR + 2), 'abc', '2025,5']) {
    await fillForm(page, { season });
    await button(page, 'Salvează').click();
    await expect(errors).toHaveText([seasonError]);
    await expect(field(page, 'Sezon (anul recoltei)')).toHaveAccessibleDescription(seasonError);
  }

  await fillForm(page, { season: String(THIS_YEAR) });
  const areaInvalid = 'Suprafața cultivată trebuie să fie un număr mai mare decât zero.';
  for (const [area, message] of [
    ['100', 'Suprafața cultivată depășește suprafața parcelei, de 15,40 ha.'],
    ['0', areaInvalid],
    ['0,001', areaInvalid],
    ['abc', areaInvalid],
  ] as const) {
    await fillForm(page, { area });
    await button(page, 'Salvează').click();
    await expect(errors).toHaveText([message]);
    await expect(field(page, 'Suprafață cultivată (ha)')).toHaveAccessibleDescription(message);
  }

  await button(page, 'Renunță').click();
  await expectCrops(page, [WHEAT_016, RAPESEED_016]);
  await expectCurrentCrop(page, '016', 'Grâu');
});

test('a user without the permission reads the crops and cannot change them', async ({ page }) => {
  await openMapWith(page, 'user-farmer', ({ users }) => ({
    users: users.map((user) => ({
      ...user,
      permissions: user.permissions.filter((permission) => permission !== 'parcels.editRecords'),
    })),
  }));
  await openCrops(page, '019');
  await expectCrops(page, [
    ['Grâu', `${String(THIS_YEAR)}, ${MAIN}`, '14,00 ha'],
    ['Porumb', `${String(THIS_YEAR - 1)}, ${MAIN}`, '14,00 ha'],
  ]);
  await expect(cropsTab(page).getByRole('button')).toHaveCount(0);
});

test('the legend lists the current crops of the selected client', async ({ page }) => {
  await openMap(page);
  await expect(legendEntries(page)).toHaveText(['Blocuri fizice', ...CROPS_OF_DEMO_DATA]);
  await blocks(page).uncheck();
  await expect(legendEntries(page)).toHaveText(CROPS_OF_DEMO_DATA);
  await client(page, 'Ion Popescu (demo)').click();
  await expect(legendEntries(page)).toHaveText(CROPS_OF_FARMER);
  await treeClearFilter(page).click();
  await expect(legendEntries(page)).toHaveText(CROPS_OF_DEMO_DATA);
  await switchAccount(page, 'user-farmer');
  await expect(legendEntries(page)).toHaveText(CROPS_OF_FARMER);
  await parcels(page).uncheck();
  await expect(legendEntries(page)).toHaveCount(0);
});

test('the longest legend is completely visible and covers no other label', async ({ page }) => {
  // Every crop and a parcel without one: more entries than the demo data has.
  await openMapWith(page, 'user-admin', ({ crops, parcels: all }) => ({
    crops: CROP_TYPES.flatMap((type, index) => {
      const crop = crops.find(({ parcelId }) => parcelId === all[index]?.id);
      return crop ? [{ ...crop, type }] : [];
    }),
  }));
  await expect(legendEntries(page)).toHaveCount(CROP_TYPES.length + 2);
  const legend = await box(page.getByRole('region', { name: 'Legendă' }));
  const frame = await box(map(page));
  expect(legend.x).toBeGreaterThanOrEqual(frame.x);
  expect(legend.y).toBeGreaterThanOrEqual(frame.y);
  expect(legend.x + legend.width).toBeLessThanOrEqual(frame.x + frame.width);
  expect(legend.y + legend.height).toBeLessThanOrEqual(frame.y + frame.height);

  for (const other of [
    page.getByText('Hartă demo', { exact: true }),
    parcelCount(page),
    map(page).locator('.maplibregl-ctrl-group'),
    scale(page),
    map(page).locator('.maplibregl-ctrl-attrib'),
  ]) {
    const { x, y, width, height } = await box(other);
    const apart =
      x >= legend.x + legend.width ||
      legend.x >= x + width ||
      y >= legend.y + legend.height ||
      legend.y >= y + height;
    expect(apart).toBe(true);
  }
});

test('a saved crop changes the legend and keeps the crop filter of the table', async ({ page }) => {
  await openMapAs(page, 'user-farmer');
  await openCrops(page, '020');
  await expectColour(page, '020', 'corn');
  await tableFilter(page, 'Cultură').selectOption('Porumb');
  await expectRows(page, ['020']);

  await addCrop(page, {
    type: 'Rapiță',
    season: String(THIS_YEAR),
    kind: MAIN,
    area: '13,53',
  });
  await expect(legendEntries(page)).toHaveText(['Blocuri fizice', 'Grâu', 'Rapiță', 'Orz']);
  await expectColour(page, '020', 'rapeseed');

  await expect(tableFilter(page, 'Cultură')).toHaveValue('corn');
  await expectRows(page, []);
  await page.getByRole('button', { name: 'Șterge căutarea și filtrele' }).click();
  await expectRows(page, ['019', '020', '024', '025']);
});

test('an open form disables the other controls until save or cancel', async ({ page }) => {
  await openMapAs(page, 'user-company');
  await openCrops(page, '016');
  const others = [button(page, 'Adaugă'), ...(await editButtons(page).all())];
  expect(others).toHaveLength(3);

  for (const close of ['Renunță', 'Salvează']) {
    for (const control of others) await expect(control).toBeEnabled();
    await editButton(page, 'Grâu', THIS_YEAR).click();
    for (const control of others) await expect(control).toBeDisabled();
    await button(page, close).click();
  }
  for (const control of others) await expect(control).toBeEnabled();
});

test.describe('unsaved input', () => {
  const PARCEL_NUMBER = '019';
  const NOTE = 'Nesalvat';

  /** Parcel 019 with a changed form. The map was opened from another screen, for "Back". */
  async function openChangedForm(page: Page) {
    await openMap(page);
    await openScreen(page, 'Clienți');
    await openScreen(page, 'Hartă');
    await expect(map(page)).toHaveAttribute('data-ready', 'true');
    await openCrops(page, PARCEL_NUMBER);
    await editButton(page, 'Grâu', THIS_YEAR).click();
    await fillForm(page, { type: 'Rapiță', notes: NOTE });
  }

  async function expectInputKept(page: Page) {
    // The dialog removes its text once the answer is processed, a moment after it closes. Until
    // then, the application drops another way out, which only a test is fast enough to try.
    await expect(page.getByText('Datele nesalvate din formularele parcelei se pierd.')).toHaveCount(
      0,
    );
    await expect(field(page, 'Cultură')).toHaveValue('rapeseed');
    await expect(field(page, 'Note')).toHaveValue(NOTE);
  }

  const noParcel = async (page: Page) => {
    await expect(details(page)).toContainText('Nicio parcelă selectată');
  };
  const clientsScreen = async (page: Page) => {
    await expect(page.getByRole('heading', { name: 'Clienți', level: 1 })).toBeVisible();
  };

  const WAYS_OUT: {
    name: string;
    prepare?: (page: Page) => Promise<unknown>;
    leave: (page: Page) => Promise<unknown>;
    expectLeft: (page: Page) => Promise<void>;
  }[] = [
    {
      name: 'another row',
      leave: (page) => selectRow(page, '017'),
      expectLeft: async (page) => {
        await expect(parcelSummary(page).first()).toHaveText('017');
      },
    },
    {
      name: 'a block',
      // The own client of the parcel, so this asks nothing.
      prepare: (page) => fitTo(page, FARMER_RO, 2),
      leave: async (page) => {
        const geometries = ['019', '020', '024', '025'].map(parcelGeometry);
        const areaOf = await fittedView(page, geometries, 2);
        await clickMiddle(page, await areaOf(blockGeometry('IL-0004')));
      },
      expectLeft: async (page) => {
        await expect(blockDetails(page).first()).toHaveText('IL-0004');
      },
    },
    {
      name: 'empty map',
      leave: async (page) => {
        await settledMapImage(page);
        const { x, y, width } = await box(map(page));
        // North of the block, beside the zoom buttons.
        await page.mouse.click(x + width - 80, y + 10);
      },
      expectLeft: noParcel,
    },
    {
      name: 'the parcel layer',
      leave: (page) => parcels(page).click(),
      expectLeft: async (page) => {
        await noParcel(page);
        await expect(parcels(page)).not.toBeChecked();
      },
    },
    {
      name: 'another client',
      leave: (page) => client(page, 'Maria Ionescu (demo)').click(),
      expectLeft: async (page) => {
        await noParcel(page);
        await expectRows(page, ['001', '002', '003', '004', '005']);
      },
    },
    {
      name: 'another screen',
      leave: (page) => openScreen(page, 'Clienți'),
      expectLeft: clientsScreen,
    },
    {
      name: 'the Back button',
      leave: (page) => page.evaluate(() => history.back()),
      expectLeft: clientsScreen,
    },
    {
      name: 'another account',
      leave: async (page) => {
        await page.getByRole('button', { name: /^Cont:/ }).click();
        await page.getByLabel('Cont demo').selectOption('user-farmer');
      },
      expectLeft: async (page) => {
        await noParcel(page);
        await expectRows(page, ['019', '020', '024', '025']);
      },
    },
  ];

  for (const { name, prepare, leave, expectLeft } of WAYS_OUT) {
    test(`asks once before ${name} discards it`, async ({ page }) => {
      await openChangedForm(page);
      await prepare?.(page);

      await leave(page);
      await expect(question(page)).toBeVisible();
      await question(page).getByRole('button', { name: 'Renunță' }).click();
      await expectInputKept(page);

      await leave(page);
      await question(page).getByRole('button', { name: 'Continuă fără salvare' }).click();
      await expectLeft(page);
      await expect(question(page)).toBeHidden();
    });
  }

  test('is not saved by "confirm"', async ({ page }) => {
    await openChangedForm(page);
    await selectRow(page, '017');
    await question(page).getByRole('button', { name: 'Continuă fără salvare' }).click();
    await expect(parcelSummary(page).first()).toHaveText('017');
    await expect(tableRow(page, PARCEL_NUMBER).getByRole('cell').nth(CROP_COLUMN)).toHaveText(
      'Grâu',
    );
    // The form of the old parcel is gone, and nothing asks again.
    await openCrops(page, PARCEL_NUMBER);
    await expect(question(page)).toBeHidden();
    await expect(button(page, 'Salvează')).toHaveCount(0);
    await expect(editButton(page, 'Grâu', THIS_YEAR)).toBeEnabled();
  });

  test('is protected on the details screen too', async ({ page }) => {
    await openMap(page);
    await selectRow(page, PARCEL_NUMBER);
    await openScreen(page, 'Detalii parcelă');
    await tab(page, 'Culturi').click();
    await editButton(page, 'Grâu', THIS_YEAR).click();
    await fillForm(page, { type: 'Rapiță', notes: NOTE });

    await openScreen(page, 'Hartă');
    await question(page).getByRole('button', { name: 'Renunță' }).click();
    await expectInputKept(page);
    await openScreen(page, 'Hartă');
    await question(page).getByRole('button', { name: 'Continuă fără salvare' }).click();
    await expect(map(page)).toHaveAttribute('data-ready', 'true');
    await expect(question(page)).toBeHidden();
  });

  for (const close of ['Salvează', 'Renunță']) {
    test(`is gone after "${close}", so nothing asks`, async ({ page }) => {
      await openChangedForm(page);
      await button(page, close).click();
      await selectRow(page, '017');
      await expect(parcelSummary(page).first()).toHaveText('017');
      await expect(question(page)).toBeHidden();
    });
  }
});
