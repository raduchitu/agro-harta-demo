import { describe, expect, it } from 'vitest';
import type { County } from '@/domain/types';
import { checkRoCode } from '@/features/clients/roCode';
import {
  isRoCode,
  toImportParcels,
  type PlaceValue,
  type PreviewParcel,
} from '@/features/shp-import/previewParcels';

const fromUser = <T extends string>(value: T | null): PlaceValue<T> => ({ source: 'user', value });

const previewed = (values: Partial<PreviewParcel> = {}): PreviewParcel => ({
  number: '7',
  geometry: { type: 'Polygon', coordinates: [] },
  attributes: { nume: 'A' },
  county: { source: 'file', value: 'Brăila' },
  locality: { source: 'block', value: 'Însurăței' },
  crop: null,
  cropIssue: null,
  ...values,
});

describe('the parcels of an import request', () => {
  it('have the values of the preview, without their source and the crop issue', () => {
    const crop = { type: 'corn', seasonYear: 2026, cultivatedAreaHa: 99 } as const;
    const parcels = [
      previewed({ cropIssue: 'unusable' }),
      previewed({
        number: '8',
        county: fromUser<County>('Galați'),
        locality: fromUser('Tecuci'),
        crop,
        cropIssue: 'larger',
      }),
    ];
    const common = { geometry: { type: 'Polygon', coordinates: [] }, attributes: { nume: 'A' } };
    expect(toImportParcels(parcels)).toStrictEqual([
      { ...common, number: '7', county: 'Brăila', locality: 'Însurăței', crop: null },
      { ...common, number: '8', county: 'Galați', locality: 'Tecuci', crop },
    ]);
  });

  it.each<[string, Partial<PreviewParcel>]>([
    ['county', { county: fromUser<County>(null) }],
    ['locality', { locality: fromUser<string>(null) }],
  ])('are absent while one parcel has no %s', (_name, missing) => {
    expect(toImportParcels([previewed(), previewed(missing), previewed()])).toBeNull();
  });
});

/** The clients screen has the same check. Features cannot share it, so every case runs through both. */
describe('a typed RO code', () => {
  it.each<[string, boolean]>([
    ['RO900000099', true],
    [' ro900000099 ', true],
    ['Ro900000099\t', true],
    ['', false],
    ['  ', false],
    ['ABC', false],
    ['RO90000009', false],
    ['RO9000000999', false],
    ['900000099', false],
    ['RO 900000099', false],
    ['RO90000009A', false],
    ['XRO900000099', false],
  ])('"%s" has the format of a code: %s', (typed, valid) => {
    expect(isRoCode(typed)).toBe(valid);
    expect(checkRoCode(typed, []).error).toBe(valid ? null : 'invalid');
  });
});
