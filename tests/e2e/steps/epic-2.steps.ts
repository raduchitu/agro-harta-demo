import { expect, type Page } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { currentCrop } from '@/domain/parcel';
import { CROP_TYPES, type CoverageStatus, type CropType } from '@/domain/types';
import { today } from '@/lib/dates';
import { formatDate, parseDecimal } from '@/lib/format';
import common from '@/lib/locale.ro';
import { parcelStyle } from '@/map/layers/cropStyle';
import { coverageStyle } from '@/map/layers/insurance';
import { BLOCK_STYLE } from '@/map/layers/physicalBlocks';
import { expectColour } from '../support/colours';
import {
  openMap,
  parcelGeometry,
  parcelSummary,
  rowView,
  SEED,
  settledMapImage,
  tableRow,
  TILES,
} from '../support/map';

const { When, Then } = createBdd();

const TODAY = today();
const MAIN_CROP_THIS_YEAR = `${TODAY.slice(0, 4)}, Cultură principală`;
/** The crop of this year in the demo data of parcel 016, which the scenario uses. */
const DEMO_CROP = 'Grâu';
/** The values that scenario C enters. Its last details step names none of them. */
const CROP = 'Rapiță';
const TREATMENT = 'Fungicid test';
const OBSERVATION = 'Observație test';
const COMPANY_USER = 'Mihai Agro Farm (demo)';
/** The parcels of scenario E in the demo data: one with a policy for its whole area, one without. */
const INSURED_PARCEL = '001';
const UNINSURED_PARCEL = '002';
const UNINSURED_PARCEL_HA = 32.71;
/** The insured area of all parcels on the dashboard, before scenario E adds a policy. */
const DEMO_INSURED_HA = 809.34;
/** Both figures above are rounded, so their sum can be off by one hundredth. */
const DASHBOARD_TOLERANCE_HA = 0.011;
/** The column of the crop in the parcel table. */
const CROP_COLUMN = 6;
/** MapLibre rounds each blended layer. */
const COLOUR_TOLERANCE = 3;

/** Opens a tab of the parcel details and returns its content. */
async function openTab(page: Page, name: string) {
  const main = page.getByRole('main');
  await main.getByRole('tab', { name, exact: true }).click();
  return main.getByRole('tabpanel', { name, exact: true });
}

function cropType(name: string): CropType {
  const type = CROP_TYPES.find((candidate) => common.crop[candidate] === name);
  if (!type) throw new Error(`No crop type ${name}`);
  return type;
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
function blendedColour(crop: CropType): number[] {
  return [BLOCK_STYLE, parcelStyle(crop)].reduce(
    (under, { fill, fillOpacity }) =>
      under.map((value, channel) => {
        const over = Number.parseInt(fill.slice(1 + 2 * channel, 3 + 2 * channel), 16);
        return over * fillOpacity + value * (1 - fillOpacity);
      }),
    TILES.satellite.colour.split(',').map(Number),
  );
}

When('I set the current crop to {string}', async ({ page }, crop: string) => {
  const crops = await openTab(page, 'Culturi');
  await crops
    .getByRole('button', {
      name: `Modifică: ${DEMO_CROP}, ${MAIN_CROP_THIS_YEAR}`,
      exact: true,
    })
    .click();
  await crops.getByLabel('Cultură', { exact: true }).selectOption(crop);
});

When('I add the treatment {string}', async ({ page }, name: string) => {
  const treatments = await openTab(page, 'Tratamente');
  await treatments.getByRole('button', { name: 'Adaugă', exact: true }).click();
  await treatments.getByLabel('Denumire', { exact: true }).fill(name);
  await treatments.getByLabel('Categorie', { exact: true }).selectOption('Fungicid');
  await treatments.getByLabel('Data aplicării', { exact: true }).fill(TODAY);
  await treatments.getByLabel('Doză', { exact: true }).fill('0,8 l/ha');
});

When('I add the observation {string}', async ({ page }, text: string) => {
  const observations = await openTab(page, 'Observații');
  await observations.getByRole('button', { name: 'Adaugă', exact: true }).click();
  await observations.getByLabel('Text', { exact: true }).fill(text);
});

// Each tab saves its own form. The forms that are not saved yet survive the change of tab.
When('I save the changes', async ({ page }) => {
  for (const name of ['Culturi', 'Tratamente', 'Observații']) {
    const save = (await openTab(page, name)).getByRole('button', { name: 'Salvează', exact: true });
    await save.click();
    await expect(save).toHaveCount(0);
  }
});

Then('the parcel details show the crop, the treatment and the observation', async ({ page }) => {
  // With the season, because the parcel also had this crop last year.
  const crop = (await openTab(page, 'Culturi')).getByRole('listitem').first();
  await expect(crop.getByRole('paragraph')).toHaveText([CROP, MAIN_CROP_THIS_YEAR, '15,40 ha']);
  const treatment = (await openTab(page, 'Tratamente')).getByRole('listitem').first();
  await expect(treatment.getByRole('paragraph').first()).toHaveText(TREATMENT);
  const observation = (await openTab(page, 'Observații')).getByRole('listitem').first();
  await expect(observation.getByRole('paragraph')).toHaveText([
    OBSERVATION,
    `${formatDate(TODAY)}, ${COMPANY_USER}`,
  ]);
});

Then(
  'the parcel table shows the crop {string} for the parcel {string}',
  async ({ page }, crop: string, number: string) => {
    await expect(tableRow(page, number).getByRole('cell').nth(CROP_COLUMN)).toHaveText(crop);
  },
);

Then(
  'the map shows the parcel {string} in the colour of {string}',
  async ({ page }, number: string, crop: string) => {
    const expected = blendedColour(cropType(crop));
    await expect
      .poll(async () => {
        const colour = await colourOnMap(page, number);
        return Math.max(...colour.map((value, i) => Math.abs(value - (expected[i] ?? Infinity))));
      })
      .toBeLessThanOrEqual(COLOUR_TOLERANCE);
  },
);

/** Selects the parcel in the table, and checks its colour under the coverage layer. */
async function expectCoverageColour(page: Page, number: string, status: CoverageStatus) {
  await tableRow(page, number).getByRole('button').click();
  const parcel = SEED.parcels.find((candidate) => candidate.number === number);
  const crop = currentCrop(SEED.crops, parcel?.id ?? '')?.type;
  await expectColour(page, number, [BLOCK_STYLE, parcelStyle(crop), coverageStyle(status)]);
}

When('I activate the insurance coverage layer', async ({ page }) => {
  await openMap(page);
  await page.getByRole('checkbox', { name: 'Asigurări' }).check();
});

Then(
  'insured and uninsured parcels have different colours and a legend explains them',
  async ({ page }) => {
    expect(coverageStyle('insured').fill).not.toBe(coverageStyle('uninsured').fill);
    await expectCoverageColour(page, INSURED_PARCEL, 'insured');
    await expectCoverageColour(page, UNINSURED_PARCEL, 'uninsured');
    const legend = page.getByRole('region', { name: 'Legendă' });
    for (const name of [common.coverage.insured, common.coverage.uninsured]) {
      await expect(legend.getByText(name, { exact: true })).toBeVisible();
    }
  },
);

When('I select an uninsured parcel', async ({ page }) => {
  const row = tableRow(page, UNINSURED_PARCEL);
  await row.getByRole('button').click();
  await expect(row).toHaveAttribute('aria-current', 'true');
  await expect(parcelSummary(page).last()).toHaveText(common.coverage.uninsured);
});

When('I add a policy for its whole area', async ({ page }) => {
  const nextYear = `${String(Number(TODAY.slice(0, 4)) + 1)}-12-31`;
  const insurance = await openTab(page, 'Asigurare');
  await insurance.getByRole('button', { name: 'Adaugă', exact: true }).click();
  for (const [label, value] of [
    ['Număr poliță', 'TEST-1'],
    ['Asigurător', 'Asigurător test'],
    ['Produs', 'Produs test'],
    ['Suprafață asigurată (ha)', '32,71'],
    ['Sumă asigurată (RON)', '150.000'],
    ['Data de început', TODAY],
    ['Data de sfârșit', nextYear],
  ] as const) {
    await insurance.getByLabel(label, { exact: true }).fill(value);
  }
  await insurance.getByLabel('Cultură asigurată', { exact: true }).selectOption('Porumb');
});

When('I save the policy', async ({ page }) => {
  const insurance = await openTab(page, 'Asigurare');
  const save = insurance.getByRole('button', { name: 'Salvează', exact: true });
  await save.click();
  await expect(save).toHaveCount(0);
});

Then('the parcel status is {string}', async ({ page }, status: string) => {
  const insurance = await openTab(page, 'Asigurare');
  await expect(insurance.getByRole('definition').first()).toHaveText(status);
  await openTab(page, 'General');
  await expect(parcelSummary(page).last()).toHaveText(status);
  await expect(
    tableRow(page, UNINSURED_PARCEL).getByRole('cell', { name: status, exact: true }),
  ).toBeVisible();
});

Then('the insured area on the dashboard grows by the area of the parcel', async ({ page }) => {
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  await nav.getByRole('link', { name: 'Panou general', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Panou general' })).toBeVisible();
  const insured = await page.getByRole('main').getByRole('definition').first().textContent();
  const shownHa = parseDecimal((insured ?? '').replace('ha', '')) ?? 0;
  expect(Math.abs(shownHa - (DEMO_INSURED_HA + UNINSURED_PARCEL_HA))).toBeLessThan(
    DASHBOARD_TOLERANCE_HA,
  );
});
