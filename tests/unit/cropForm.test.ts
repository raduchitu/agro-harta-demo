import { describe, expect, it } from 'vitest';
import type { Crop } from '@/domain/types';
import {
  checkCropForm,
  EMPTY_CROP_FORM,
  isCropFormChanged,
  listedCrops,
  toCropForm,
  type CropFormErrors,
  type CropFormValues,
} from '@/features/parcel-details/cropForm';

const THIS_YEAR = 2026;
const PARCEL_AREA_HA = 15.4;

const VALID: CropFormValues = {
  type: 'corn',
  season: '2026',
  kind: 'second',
  area: '12,50',
  notes: '',
};
const check = (values: Partial<CropFormValues>, parcelAreaHa = PARCEL_AREA_HA) =>
  checkCropForm({ ...VALID, ...values }, parcelAreaHa, THIS_YEAR);

const crop = (values: Partial<Crop>): Crop => ({
  id: 'crop-1',
  parcelId: 'parcel-016',
  type: 'wheat',
  seasonYear: THIS_YEAR,
  kind: 'main',
  cultivatedAreaHa: PARCEL_AREA_HA,
  notes: '',
  ...values,
});

describe('the list of crops', () => {
  it('has the crops of the parcel, newest season first and the second crop above the main crop', () => {
    const crops = [
      crop({ id: 'last-main', seasonYear: THIS_YEAR - 1 }),
      crop({ id: 'main' }),
      crop({ id: 'foreign', parcelId: 'parcel-001' }),
      crop({ id: 'second', kind: 'second' }),
      crop({ id: 'next-main', seasonYear: THIS_YEAR + 1 }),
      crop({ id: 'last-second', seasonYear: THIS_YEAR - 1, kind: 'second' }),
    ];
    const expected = ['next-main', 'second', 'main', 'last-second', 'last-main'];
    expect(listedCrops(crops, 'parcel-016').map(({ id }) => id)).toEqual(expected);
    expect(listedCrops(crops.toReversed(), 'parcel-016').map(({ id }) => id)).toEqual(expected);
  });
});

describe('a valid crop form', () => {
  it('gives the values of the record', () => {
    expect(check({ season: ' 2026 ', notes: '  Irigat \n' })).toEqual({
      errors: {},
      crop: {
        type: 'corn',
        seasonYear: 2026,
        kind: 'second',
        cultivatedAreaHa: 12.5,
        notes: 'Irigat',
      },
    });
  });

  it('comes from each saved crop, also with more decimals than the form shows', () => {
    const saved = crop({ cultivatedAreaHa: 12.345, notes: 'Irigat' });
    const values = toCropForm(saved);
    expect(values).toEqual({
      type: 'wheat',
      season: '2026',
      kind: 'main',
      area: '12,35',
      notes: 'Irigat',
    });
    expect(check(values).errors).toEqual({});
  });
});

describe('an invalid crop form', () => {
  it.each<[string, Partial<CropFormValues>, CropFormErrors]>([
    [
      'all values missing',
      EMPTY_CROP_FORM,
      { type: 'typeMissing', season: 'seasonMissing', kind: 'kindMissing', area: 'areaMissing' },
    ],
    ['spaces only', { season: ' ', area: ' ' }, { season: 'seasonMissing', area: 'areaMissing' }],
    ['a season before 2000', { season: '1999' }, { season: 'seasonInvalid' }],
    ['the year after next', { season: '2028' }, { season: 'seasonInvalid' }],
    ['a season that is text', { season: 'abc' }, { season: 'seasonInvalid' }],
    ['a season with decimals', { season: '2025,5' }, { season: 'seasonInvalid' }],
    ['a zero area', { area: '0' }, { area: 'areaInvalid' }],
    ['an area that rounds to zero', { area: '0,001' }, { area: 'areaInvalid' }],
    ['an area that is text', { area: 'abc' }, { area: 'areaInvalid' }],
    ['an area above the parcel area', { area: '100' }, { area: 'areaTooLarge' }],
  ])('with %s names the field and gives no crop', (_case, values, errors) => {
    expect(check(values)).toEqual({ errors, crop: null });
  });

  it.each(['2000', '2027'])('does not include the season %s', (season) => {
    expect(check({ season }).crop?.seasonYear).toBe(Number(season));
  });

  it('compares both areas at two decimals', () => {
    expect(check({ area: '20,00' }, 19.996).errors).toEqual({});
    expect(check({ area: '20,01' }, 19.996).errors).toEqual({ area: 'areaTooLarge' });
  });
});

describe('unsaved input', () => {
  it('is any difference from the starting text', () => {
    expect(isCropFormChanged(VALID, { ...VALID })).toBe(false);
    expect(isCropFormChanged(VALID, { ...VALID, notes: 'x' })).toBe(true);
    expect(isCropFormChanged(VALID, { ...VALID, area: '12,5' })).toBe(true);
  });
});
