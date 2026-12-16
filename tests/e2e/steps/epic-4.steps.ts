import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import {
  chooseFile,
  chooseRoIdentifier,
  previewMap,
  previewRows,
  previewTable,
  samplePath,
  warnings,
} from '../support/import';

const { When, Then } = createBdd();

// TODO(4.4): the first scenario uses this step for an RO identifier that it adds itself, and
// `chooseRoIdentifier` knows only those of the demo data.
When(
  'I choose the file {string} for the RO identifier {string}',
  async ({ page }, fileName: string, roCode: string) => {
    await page.getByRole('link', { name: 'Import SHP' }).click();
    await chooseRoIdentifier(page, roCode);
    await chooseFile(page, samplePath(fileName));
  },
);

Then('the preview warns that Stereo 70 was assumed', async ({ page }) => {
  await expect(warnings(page)).toHaveText([/S-a presupus sistemul Stereo 70/]);
});

Then('the preview shows {int} parcels with their attributes', async ({ page }, count: number) => {
  await expect(previewMap(page)).toHaveAttribute('data-ready', 'true');
  await expect(previewRows(page)).toHaveCount(count);
  // The columns of the sample files.
  for (const name of ['NR_PARC', 'BLOC_FIZ', 'JUDET', 'LOCALIT', 'SUPRAF_HA']) {
    await expect(previewTable(page).getByRole('columnheader', { name, exact: true })).toBeVisible();
  }
  for (let row = 0; row < count; row += 1) {
    await expect(
      previewRows(page)
        .nth(row)
        .getByRole('cell', { name: `D${String(row + 1)}`, exact: true }),
    ).toBeVisible();
  }
});
