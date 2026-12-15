/** Order of the crop list and checks of the crop form, without React. */
import { exceedsArea } from '@/domain/parcel';
import type { Crop, CropKind, CropType } from '@/domain/types';
import { formatHectares, parseDecimal } from '@/lib/format';

export const EARLIEST_SEASON = 2000;

/** A crop sown in autumn is recorded under its harvest year. */
export function latestSeason(currentYear: number): number {
  return currentYear + 1;
}

/** Newest season first; in one season, the second crop above the main crop. */
export function listedCrops(crops: readonly Crop[], parcelId: string): Crop[] {
  return crops
    .filter((crop) => crop.parcelId === parcelId)
    .sort(
      (a, b) =>
        b.seasonYear - a.seasonYear || Number(b.kind === 'second') - Number(a.kind === 'second'),
    );
}

/** The fields hold text, as the user typed it. `''` is an empty field. */
export interface CropFormValues {
  type: CropType | '';
  season: string;
  kind: CropKind | '';
  area: string;
  notes: string;
}

export const EMPTY_CROP_FORM: CropFormValues = {
  type: '',
  season: '',
  kind: '',
  area: '',
  notes: '',
};

export function toCropForm(crop: Crop): CropFormValues {
  return {
    type: crop.type,
    season: String(crop.seasonYear),
    kind: crop.kind,
    area: formatHectares(crop.cultivatedAreaHa),
    notes: crop.notes,
  };
}

export function isCropFormChanged(start: CropFormValues, values: CropFormValues): boolean {
  return (
    values.type !== start.type ||
    values.season !== start.season ||
    values.kind !== start.kind ||
    values.area !== start.area ||
    values.notes !== start.notes
  );
}

/** The keys of the messages under `crops.errors` in the texts. */
export interface CropFormErrors {
  type?: 'typeMissing';
  season?: 'seasonMissing' | 'seasonInvalid';
  kind?: 'kindMissing';
  area?: 'areaMissing' | 'areaInvalid' | 'areaTooLarge';
}

export interface CropFormCheck {
  errors: CropFormErrors;
  /** `null` while there is an error. */
  crop: Omit<Crop, 'id' | 'parcelId'> | null;
}

function seasonError(text: string, currentYear: number): CropFormErrors['season'] {
  if (text === '') return 'seasonMissing';
  const year = Number(text);
  const valid = /^\d+$/.test(text) && year >= EARLIEST_SEASON && year <= latestSeason(currentYear);
  return valid ? undefined : 'seasonInvalid';
}

function areaError(
  text: string,
  areaHa: number | null,
  parcelAreaHa: number,
): CropFormErrors['area'] {
  if (text === '') return 'areaMissing';
  // Above zero after rounding to two decimals, so `0,001` is refused too.
  if (areaHa === null || !exceedsArea(areaHa, 0)) return 'areaInvalid';
  return exceedsArea(areaHa, parcelAreaHa) ? 'areaTooLarge' : undefined;
}

export function checkCropForm(
  { type, season, kind, area, notes }: CropFormValues,
  parcelAreaHa: number,
  currentYear: number,
): CropFormCheck {
  const errors: CropFormErrors = {};
  const areaHa = parseDecimal(area);
  const wrongSeason = seasonError(season.trim(), currentYear);
  const wrongArea = areaError(area.trim(), areaHa, parcelAreaHa);
  if (!type) errors.type = 'typeMissing';
  if (wrongSeason) errors.season = wrongSeason;
  if (!kind) errors.kind = 'kindMissing';
  if (wrongArea) errors.area = wrongArea;

  if (!type || wrongSeason || !kind || wrongArea || areaHa === null) return { errors, crop: null };
  return {
    errors,
    crop: {
      type,
      seasonYear: Number(season),
      kind,
      cultivatedAreaHa: areaHa,
      notes: notes.trim(),
    },
  };
}
