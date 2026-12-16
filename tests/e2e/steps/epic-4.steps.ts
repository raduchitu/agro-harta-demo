import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import {
  addButton,
  addRoCode,
  branch,
  countyField,
  expectSaved,
  holdingField,
  openScreen,
  textField,
} from '../support/clients';
import {
  chooseFile,
  chooseRoIdentifier,
  confirmButton,
  expectMapFits,
  importResult,
  openImportedParcels,
  previewMap,
  previewRows,
  previewTable,
  samplePath,
  storedTables,
  warnings,
} from '../support/import';
import { parcelCount, tableRows } from '../support/map';

const { When, Then } = createBdd();

When('I create the holding {string}', async ({ page }, name: string) => {
  await openScreen(page, 'Clienți');
  await addButton(page, 'holding').click();
  await textField(page, 'Nume').fill(name);
  await expectSaved(page);
});

When(
  'I add the company {string} to the holding {string}',
  async ({ page }, name: string, holding: string) => {
    await addButton(page, 'companie').click();
    await textField(page, 'Nume').fill(name);
    await textField(page, 'CUI').fill('TEST-0001');
    await countyField(page).selectOption('Ialomița');
    await holdingField(page).selectOption({ label: holding });
    await expectSaved(page);
    await expect(branch(page, holding)).toContainText(name);
  },
);

When(
  'I add the RO identifier {string} to the company {string}',
  async ({ page }, roCode: string, company: string) => {
    await addRoCode(page, company, roCode);
    await expect(branch(page, company)).toContainText(roCode);
  },
);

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

When('I confirm the import', async ({ page }) => {
  await confirmButton(page).click();
  await expect(importResult(page)).toBeVisible();
});

Then(
  'the map and the table show the {int} parcels of {string}',
  async ({ page }, count: number, company: string) => {
    const { companies, roIdentifiers, parcels } = await storedTables(page);
    const owner = companies.find(({ name }) => name === company);
    const roIds = roIdentifiers.filter((ro) => ro.owner.id === owner?.id).map(({ id }) => id);
    const owned = parcels.filter(({ roIdentifierId }) => roIds.includes(roIdentifierId));
    expect(owned).toHaveLength(count);

    await openImportedParcels(page);
    await expect(parcelCount(page)).toHaveText(`${String(count)} parcele vizibile`);
    await expect(tableRows(page)).toHaveCount(count);
    await expect(tableRows(page).filter({ hasText: company })).toHaveCount(count);
    await expectMapFits(
      page,
      owned.map(({ geometryOriginal }) => geometryOriginal),
    );
  },
);
