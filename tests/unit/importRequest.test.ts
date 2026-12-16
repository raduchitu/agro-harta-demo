import { describe, expect, it } from 'vitest';
import { correctedRoCode } from '@/domain/roCode';
import type { County, RoIdentifier } from '@/domain/types';
import { checkRoCode } from '@/features/clients/roCode';
import {
  checkParcels,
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

const CHOSEN: RoIdentifier = {
  id: 'ro-01',
  code: 'RO900000001',
  owner: { kind: 'company', id: 'company-01' },
};

/**
 * One rule for the store, which the import screen asks, for the form of the clients screen and for
 * the column `farm_id` of a file.
 */
describe('a typed RO code', () => {
  it.each<[string, boolean]>([
    ['RO900000099', true],
    [' ro900000099 ', true],
    ['Ro900000099\t', true],
    ['', false],
    ['  ', false],
    ['ABC', false],
    ['RO90000009', false],
    ['RO9000000999', true],
    ['RO900000000000099', true],
    ['RO000000001', true],
    ['900000099', false],
    ['RO 900000099', false],
    ['RO90000009A', false],
    ['XRO900000099', false],
  ])('"%s" has the format of a code: %s', (typed, valid) => {
    const code = valid ? typed.trim().toUpperCase() : null;
    expect(correctedRoCode(typed)).toBe(code);
    expect(checkRoCode(typed, [])).toEqual({ code, error: valid ? null : 'invalid' });
    const file = [previewed({ attributes: { farm_id: typed } })];
    expect(checkParcels(file, CHOSEN, []).otherRoCodes).toEqual(valid ? [code] : []);
  });
});
