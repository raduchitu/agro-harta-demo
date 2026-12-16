/**
 * The location and the crop of each parcel in the preview, and what is doubtful about them,
 * without React. See AD-13 for the columns and the codes.
 */
import { booleanWithin } from '@turf/boolean-within';
import { countyByCode } from '@/domain/counties';
import { exceedsArea } from '@/domain/parcel';
import type {
  AttributeValue,
  County,
  CropType,
  Parcel,
  PhysicalBlock,
  RoIdentifier,
} from '@/domain/types';
import { areaHa } from '@/gis/area';
import type { ParsedParcel } from '@/gis/shpImport';
import type { ImportParcel } from '@/store';

/** A county or a locality, and where it comes from. Only the user can leave it missing: `null`. */
export type PlaceValue<T extends string> =
  { source: 'file' | 'block'; value: T } | { source: 'user'; value: T | null };

export interface PreviewParcel extends ParsedParcel {
  county: PlaceValue<County>;
  locality: PlaceValue<string>;
  crop: ImportParcel['crop'];
  /** A known crop code without a usable season or area, or a crop larger than its parcel. */
  cropIssue: 'unusable' | 'larger' | null;
}

// --- From the file and the blocks --------------------------------------------

const CROP_BY_CODE = new Map<string, CropType>([
  ['101', 'wheat'],
  ['105', 'barley'],
  ['106', 'twoRowBarley'],
  ['108', 'corn'],
  ['201', 'sunflower'],
  ['202', 'rapeseed'],
  ['451', 'fodder'],
  ['970', 'uncultivated'],
  ['974', 'alfalfa'],
]);

/** The season limits of the crop form, which this feature may not import. A test compares them. */
export const EARLIEST_SEASON = 2000;
export const latestSeason = (currentYear: number): number => currentYear + 1;

type Attributes = Record<string, AttributeValue>;
type KnownColumn = 'farm_id' | 'judet' | 'commune' | 'crop_code' | 'year' | 'area_dec';

/** The text of a cell, or `''`. Column names also count in capital letters (Radu, 2026-12-16). */
function textIn(attributes: Attributes, column: KnownColumn): string {
  const name = Object.keys(attributes).find((key) => key.toLowerCase() === column);
  return name === undefined ? '' : String(attributes[name] ?? '').trim();
}

function firstPlace<T extends string>(
  fromFile: T | undefined,
  fromBlock: T | undefined,
): PlaceValue<T> {
  if (fromFile) return { source: 'file', value: fromFile };
  if (fromBlock) return { source: 'block', value: fromBlock };
  return { source: 'user', value: null };
}

function readCrop(
  { attributes, geometry }: ParsedParcel,
  currentYear: number,
): Pick<PreviewParcel, 'crop' | 'cropIssue'> {
  const type = CROP_BY_CODE.get(textIn(attributes, 'crop_code'));
  if (!type) return { crop: null, cropIssue: null };
  // A blank text gives 0, other text `NaN`, and `1e999` infinity: none of them passes the checks.
  const seasonYear = Number(textIn(attributes, 'year'));
  const cultivatedAreaHa = Number(textIn(attributes, 'area_dec'));
  const isSeason =
    Number.isInteger(seasonYear) &&
    seasonYear >= EARLIEST_SEASON &&
    seasonYear <= latestSeason(currentYear);
  // Above zero after rounding to two decimals, as in the crop form.
  const isArea = Number.isFinite(cultivatedAreaHa) && exceedsArea(cultivatedAreaHa, 0);
  if (!isSeason || !isArea) return { crop: null, cropIssue: 'unusable' };
  return {
    crop: { type, seasonYear, cultivatedAreaHa },
    cropIssue: exceedsArea(cultivatedAreaHa, areaHa(geometry)) ? 'larger' : null,
  };
}

/** The first step: what the file and the blocks tell. It does not depend on the user. */
export function resolveParcels(
  parcels: readonly ParsedParcel[],
  blocks: readonly PhysicalBlock[],
  currentYear: number,
): PreviewParcel[] {
  return parcels.map((parcel) => {
    const block = blocks.find(({ geometry }) => booleanWithin(parcel.geometry, geometry));
    return {
      ...parcel,
      county: firstPlace(countyByCode(textIn(parcel.attributes, 'judet')), block?.county),
      locality: firstPlace(textIn(parcel.attributes, 'commune'), block?.locality),
      ...readCrop(parcel, currentYear),
    };
  });
}

// --- From the user -----------------------------------------------------------

/** What the user typed for one missing value. `''` is an empty field. */
export interface LocationAnswer<T extends string> {
  /** For every parcel without an own value. */
  common: T | '';
  /** By the position of the parcel in the file, because numbers can repeat. */
  own: ReadonlyMap<number, T | ''>;
}

export const NO_ANSWER: LocationAnswer<never> = { common: '', own: new Map() };

const isBlank = (text: string): boolean => text.trim() === '';

/** The text for the field of one parcel, as the user typed it. */
export function answerFor<T extends string>(
  { common, own }: LocationAnswer<T>,
  index: number,
): T | '' {
  return own.get(index) ?? common;
}

/** A new common value. It also fills the parcels whose own value is blank. */
export function answerAll<T extends string>(
  { own }: LocationAnswer<T>,
  common: T | '',
): LocationAnswer<T> {
  return { common, own: new Map([...own].filter(([, value]) => !isBlank(value))) };
}

export function answerOne<T extends string>(
  { common, own }: LocationAnswer<T>,
  index: number,
  value: T | '',
): LocationAnswer<T> {
  return { common, own: new Map(own).set(index, value) };
}

/** The second step: fills the values that only the user can give. A blank answer stays missing. */
export function applyAnswers(
  parcels: readonly PreviewParcel[],
  county: LocationAnswer<County>,
  locality: LocationAnswer<string>,
): PreviewParcel[] {
  return parcels.map((parcel, index) => ({
    ...parcel,
    county:
      parcel.county.source === 'user'
        ? { source: 'user', value: answerFor(county, index) || null }
        : parcel.county,
    locality:
      parcel.locality.source === 'user'
        ? { source: 'user', value: answerFor(locality, index).trim() || null }
        : parcel.locality,
  }));
}

// --- For the import ----------------------------------------------------------

/** The parcels as the store takes them, or `null` while one misses its county or locality. */
export function toImportParcels(parcels: readonly PreviewParcel[]): ImportParcel[] | null {
  const complete: ImportParcel[] = [];
  for (const { number, geometry, attributes, county, locality, crop } of parcels) {
    if (county.value === null || locality.value === null) return null;
    complete.push({
      number,
      geometry,
      attributes,
      county: county.value,
      locality: locality.value,
      crop,
    });
  }
  return complete;
}

const RO_CODE = /^RO\d{9}$/;

/**
 * Whether a typed code has the right format. Outer spaces and small letters are allowed, because
 * the store corrects them. `features/clients/roCode.ts` has the same check; a test compares them.
 */
export const isRoCode = (typed: string): boolean => RO_CODE.test(typed.trim().toUpperCase());

// --- Doubtful data -----------------------------------------------------------

export interface ParcelCheck {
  /** Each RO code in the file that is not the chosen one, once. */
  otherRoCodes: string[];
  unusableCrops: number;
  largerCropAreas: number;
  /** Parcels of the file with a number that the RO identifier already has. */
  knownNumbers: number;
}

/**
 * What the user should check. None of it stops an import.
 *
 * @param roIdentifier - The chosen one. Without it, RO codes and numbers are not compared.
 * @param storedParcels - The parcels that the user may see (INV-1).
 */
export function checkParcels(
  parcels: readonly PreviewParcel[],
  roIdentifier: RoIdentifier | undefined,
  storedParcels: readonly Parcel[],
): ParcelCheck {
  const crops = {
    unusableCrops: parcels.filter(({ cropIssue }) => cropIssue === 'unusable').length,
    largerCropAreas: parcels.filter(({ cropIssue }) => cropIssue === 'larger').length,
  };
  if (!roIdentifier) return { ...crops, otherRoCodes: [], knownNumbers: 0 };

  const roCodes = new Set(parcels.map(({ attributes }) => textIn(attributes, 'farm_id')));
  const storedNumbers = new Set(
    storedParcels
      .filter(({ roIdentifierId }) => roIdentifierId === roIdentifier.id)
      .map(({ number }) => number),
  );
  return {
    ...crops,
    otherRoCodes: [...roCodes].filter((code) => RO_CODE.test(code) && code !== roIdentifier.code),
    knownNumbers: parcels.filter(({ number }) => storedNumbers.has(number)).length,
  };
}
