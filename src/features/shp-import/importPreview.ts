/** Texts of the import preview, without React. */
import type { TFunction } from 'i18next';
import type { AttributeValue } from '@/domain/types';
import type { ParsedShp } from '@/gis/shpImport';
import { formatDate, formatHectares, NO_VALUE } from '@/lib/format';
import type { ParcelCheck, PreviewParcel } from './previewParcels';

type ImportTexts = TFunction<'shpImport'>;

/** What the user should check about the file. The import record stores the same texts. */
export function warningTexts(
  { crsSource, skippedRows }: Pick<ParsedShp, 'crsSource' | 'skippedRows'>,
  t: ImportTexts,
): string[] {
  const warnings: string[] = [];
  if (crsSource === 'assumed-stereo70') warnings.push(t('warnings.assumedStereo70'));
  if (crsSource === 'unverified-prj') warnings.push(t('warnings.unverifiedSystem'));
  if (skippedRows > 0) warnings.push(t('warnings.skippedRows', { count: skippedRows }));
  return warnings;
}

/** What the user should check about the parcels. The import record stores these texts too. */
export function parcelWarningTexts(
  { otherRoCodes, unusableCrops, largerCropAreas, knownNumbers }: ParcelCheck,
  chosenRoCode: string,
  t: ImportTexts,
): string[] {
  const warnings: string[] = [];
  if (otherRoCodes.length > 0) {
    warnings.push(
      t('warnings.otherRoCode', { codes: otherRoCodes.join(', '), chosen: chosenRoCode }),
    );
  }
  if (knownNumbers > 0) warnings.push(t('warnings.knownNumbers', { count: knownNumbers }));
  if (unusableCrops > 0) warnings.push(t('warnings.unusableCrops', { count: unusableCrops }));
  if (largerCropAreas > 0) warnings.push(t('warnings.largerCropAreas', { count: largerCropAreas }));
  return warnings;
}

/** `Orzoaică, 2026, 12,34 ha`, or the dash. */
export function cropText(crop: PreviewParcel['crop'], t: ImportTexts): string {
  if (!crop) return NO_VALUE;
  return t('cropValue', {
    name: t(`crop.${crop.type}`, { ns: 'common' }),
    season: crop.seasonYear,
    area: formatHectares(crop.cultivatedAreaHa),
  });
}

/**
 * The same format as in the tab "General", which this feature may not import (AD-11): no thousands
 * point, so that a year stays `2026`, and 20 decimals, because the default of 3 would round.
 */
const IMPORTED_NUMBER = new Intl.NumberFormat('ro-RO', {
  useGrouping: false,
  maximumFractionDigits: 20,
});

/** `isDate` tells an ISO date from a text that only looks like one. */
export function cellText(
  value: AttributeValue | undefined,
  isDate: boolean,
  t: ImportTexts,
): string {
  if (value === undefined || value === null || value === '') return NO_VALUE;
  if (typeof value === 'boolean') return value ? t('yes') : t('no');
  if (typeof value === 'number') return IMPORTED_NUMBER.format(value);
  return isDate ? formatDate(value) : value;
}
