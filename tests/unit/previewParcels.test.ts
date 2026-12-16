import { readFileSync } from 'node:fs';
import path from 'node:path';
import i18next from 'i18next';
import type { Position } from 'geojson';
import { describe, expect, it } from 'vitest';
import '@/app/i18n';
import { generateSeed } from '@/data/generateSeed';
import type {
  AreaGeometry,
  AttributeValue,
  County,
  Parcel,
  PhysicalBlock,
  RoIdentifier,
} from '@/domain/types';
import * as cropForm from '@/features/parcel-details/cropForm';
import { cropText, parcelWarningTexts } from '@/features/shp-import/importPreview';
import {
  answerAll,
  answerFor,
  answerOne,
  applyAnswers,
  checkParcels,
  EARLIEST_SEASON,
  latestSeason,
  NO_ANSWER,
  resolveParcels,
  roCodesIn,
  type LocationAnswer,
  type PreviewParcel,
} from '@/features/shp-import/previewParcels';
import { areaHa } from '@/gis/area';
import { parseShpZip, type ParsedParcel } from '@/gis/shpImport';

const SAMPLES_DIR = path.resolve(import.meta.dirname, '../../public/samples');
const THIS_YEAR = 2026;
const t = i18next.getFixedT('ro', 'shpImport');
const { physicalBlocks, parcels: demoParcels } = generateSeed({ referenceDate: '2026-06-01' });

type Attributes = Record<string, AttributeValue>;

/** In degrees; about 1 km high. */
const BLOCK_SIZE = 0.01;
const BLOCK_CORNER: Position = [27, 44.6];
/** About 88 ha. Every parcel below is inside it or far away from it. */
const BLOCK: PhysicalBlock = {
  id: 'IL-9999',
  county: 'Ialomița',
  locality: 'Căzănești',
  geometry: { type: 'Polygon', coordinates: [ring(BLOCK_CORNER, BLOCK_SIZE)] },
};
const INSIDE = ring([27.002, 44.602], 0.002);
const ALSO_INSIDE = ring([27.006, 44.606], 0.002);
const OUTSIDE = ring([28, 45], 0.002);
const PARTLY_OUTSIDE = ring([27.009, 44.602], 0.002);

function ring([x = 0, y = 0]: Position, size: number): Position[] {
  return [
    [x, y],
    [x, y + size],
    [x + size, y + size],
    [x + size, y],
    [x, y],
  ];
}

const polygon = (outer: Position[]): AreaGeometry => ({ type: 'Polygon', coordinates: [outer] });

const parsed = (
  attributes: Attributes = {},
  geometry: AreaGeometry = polygon(OUTSIDE),
  number = '1',
): ParsedParcel => ({ number, geometry, attributes });

const resolve = (...parcels: ParsedParcel[]): PreviewParcel[] =>
  resolveParcels(parcels, [BLOCK], THIS_YEAR);

function only<T>([first, ...others]: T[]): T {
  if (first === undefined || others.length > 0) throw new Error('Expected one value');
  return first;
}

async function sample(name: string): Promise<PreviewParcel[]> {
  const file = new File([readFileSync(path.join(SAMPLES_DIR, name))], name);
  return resolveParcels((await parseShpZip(file)).parcels, physicalBlocks, THIS_YEAR);
}

/** The parcels with these answers of the user. */
const answered = (
  parcels: PreviewParcel[],
  {
    county = NO_ANSWER,
    locality = NO_ANSWER,
  }: { county?: LocationAnswer<County>; locality?: LocationAnswer<string> },
) => applyAnswers(parcels, county, locality);

const localities = (parcels: PreviewParcel[]) => parcels.map(({ locality }) => locality.value);

const FROM_USER = { source: 'user', value: null };

describe('the location of a parcel', () => {
  it('comes from the block when the file has no location columns', () => {
    expect(only(resolve(parsed({}, polygon(INSIDE))))).toMatchObject({
      county: { source: 'block', value: 'Ialomița' },
      locality: { source: 'block', value: 'Căzănești' },
    });
  });

  it.each([
    ['demo-ialomita-stereo70.zip', 4, 'Ialomița', 'Căzănești'],
    ['demo-constanta-stereo70.zip', 5, 'Constanța', 'Topraisar'],
    ['demo-teleorman-fara-prj.zip', 3, 'Teleorman', 'Drăgănești-Vlașca'],
  ])('comes from the block for each parcel of %s', async (name, count, county, locality) => {
    const parcels = await sample(name);
    expect(parcels).toHaveLength(count);
    for (const parcel of parcels) {
      expect(parcel.county).toEqual({ source: 'block', value: county });
      expect(parcel.locality).toEqual({ source: 'block', value: locality });
    }
  });

  it('comes from the file for each parcel of demo-braila-apia.zip', async () => {
    const parcels = await sample('demo-braila-apia.zip');
    expect(parcels).toHaveLength(5);
    for (const parcel of parcels) {
      expect(parcel.county).toEqual({ source: 'file', value: 'Brăila' });
      expect(parcel.locality).toEqual({ source: 'file', value: 'Însurăței' });
    }
  });

  it('comes from the file before the block', () => {
    const attributes = { judet: 'BR', commune: 'Însurăței' };
    expect(only(resolve(parsed(attributes, polygon(INSIDE))))).toMatchObject({
      county: { source: 'file', value: 'Brăila' },
      locality: { source: 'file', value: 'Însurăței' },
    });
  });

  it.each<[string, AreaGeometry]>([
    ['outside all blocks', polygon(OUTSIDE)],
    ['partly outside a block', polygon(PARTLY_OUTSIDE)],
    [
      'with one part outside the block',
      { type: 'MultiPolygon', coordinates: [[INSIDE], [OUTSIDE]] },
    ],
  ])('is asked from the user for a parcel %s', (_name, geometry) => {
    expect(only(resolve(parsed({}, geometry)))).toMatchObject({
      county: FROM_USER,
      locality: FROM_USER,
    });
  });

  it('comes from the block that contains all parts of a parcel', () => {
    const geometry: AreaGeometry = {
      type: 'MultiPolygon',
      coordinates: [[INSIDE], [ALSO_INSIDE]],
    };
    expect(only(resolve(parsed({}, geometry))).locality).toEqual({
      source: 'block',
      value: 'Căzănești',
    });
  });

  it('is found for a boundary that repeats a point', () => {
    const [first = [], ...rest] = INSIDE;
    expect(only(resolve(parsed({}, polygon([first, first, ...rest])))).county.source).toBe('block');
  });

  it.each([
    ['is blank', { judet: 'BR', commune: '' }],
    ['has only spaces', { judet: 'BR', commune: '  ' }],
    ['is null', { judet: 'BR', commune: null }],
    ['has no column', { judet: 'BR' }],
  ])('misses only the locality when the commune %s', (_name, attributes) => {
    expect(only(resolve(parsed(attributes)))).toMatchObject({
      county: { source: 'file', value: 'Brăila' },
      locality: FROM_USER,
    });
  });

  it.each(['XX', '', 'constructor', null])('misses the county for the code %j', (judet) => {
    expect(only(resolve(parsed({ judet, commune: 'Însurăței' })))).toMatchObject({
      county: FROM_USER,
      locality: { source: 'file', value: 'Însurăței' },
    });
  });

  it('takes the county from the block when the file has its name instead of its code', () => {
    expect(only(resolve(parsed({ JUDET: 'Ialomița' }, polygon(INSIDE)))).county).toEqual({
      source: 'block',
      value: 'Ialomița',
    });
  });
});

describe('the crop of a parcel', () => {
  const VALID = { crop_code: 106, year: 2026, area_dec: 12.34 };
  /** Larger than every declared area in these tests. */
  const LARGE = polygon(ring([27, 44.6], BLOCK_SIZE));
  const withCrop = (attributes: Attributes, geometry = LARGE) =>
    only(resolve(parsed({ ...VALID, ...attributes }, geometry)));

  it('has the type of the code, the season and the declared area', () => {
    const { crop, cropIssue } = withCrop({});
    expect(crop).toEqual({ type: 'twoRowBarley', seasonYear: 2026, cultivatedAreaHa: 12.34 });
    expect(cropIssue).toBeNull();
    expect(cropText(crop, t)).toBe('Orzoaică, 2026, 12,34 ha');
  });

  it.each([
    [101, 'wheat'],
    [105, 'barley'],
    [106, 'twoRowBarley'],
    [108, 'corn'],
    [201, 'sunflower'],
    [202, 'rapeseed'],
    [451, 'fodder'],
    [970, 'uncultivated'],
    [974, 'alfalfa'],
  ])('for the code %i is %s, also when the code is a text', (code, type) => {
    expect(withCrop({ crop_code: code }).crop?.type).toBe(type);
    expect(withCrop({ crop_code: String(code) }).crop?.type).toBe(type);
  });

  it('is read for each parcel of demo-braila-apia.zip', async () => {
    const parcels = await sample('demo-braila-apia.zip');
    expect(parcels.map(({ crop }) => crop?.type)).toEqual([
      'wheat',
      'twoRowBarley',
      'corn',
      'fodder',
      'uncultivated',
    ]);
    expect(parcels.every(({ cropIssue }) => cropIssue === null)).toBe(true);
  });

  it.each([2000, THIS_YEAR + 1])('is accepted for the season %i', (year) => {
    expect(withCrop({ year }).crop?.seasonYear).toBe(year);
  });

  it('has the same season limits as the crop form', () => {
    expect(EARLIEST_SEASON).toBe(cropForm.EARLIEST_SEASON);
    expect(latestSeason(THIS_YEAR)).toBe(cropForm.latestSeason(THIS_YEAR));
  });

  it.each<[string, Attributes]>([
    ['an unknown code', { crop_code: 999, crop_name: 'Soia' }],
    ['a blank code', { crop_code: null, crop_name: 'Soia' }],
    ['an empty code', { crop_code: '', crop_name: 'Soia' }],
  ])('is absent without a warning for %s', (_name, attributes) => {
    const { crop, cropIssue, attributes: kept } = withCrop(attributes);
    expect(crop).toBeNull();
    expect(cropIssue).toBeNull();
    expect(cropText(crop, t)).toBe('–');
    expect(kept).toEqual({ ...VALID, ...attributes });
  });

  it('is absent without a warning when the file has no crop columns', () => {
    expect(only(resolve(parsed()))).toMatchObject({ crop: null, cropIssue: null });
  });

  const UNUSABLE: Attributes[] = [
    { year: null },
    { year: 1999 },
    { year: THIS_YEAR + 2 },
    { area_dec: null },
    { area_dec: 0.001 },
  ].map((values) => ({ ...VALID, crop_code: 101, ...values }));

  it.each(UNUSABLE)('is refused for season $year and area $area_dec', (attributes) => {
    const parcel = withCrop(attributes);
    expect(parcel).toMatchObject({ crop: null, cropIssue: 'unusable' });
    expect(parcel.attributes).toEqual(attributes);
  });

  it.each<Attributes>([
    { year: 2026.5 },
    { year: 'anul' },
    { area_dec: -1 },
    { area_dec: '' },
    { area_dec: 'Infinity' },
    { area_dec: '1e999' },
  ])('is refused for the values %j', (attributes) => {
    expect(withCrop(attributes)).toMatchObject({ crop: null, cropIssue: 'unusable' });
  });

  it('gives one warning with the number of parcels with an unusable crop', () => {
    const parcels = resolve(...UNUSABLE.map((attributes) => parsed(attributes)), parsed(VALID));
    expect(checkParcels(parcels, undefined, []).unusableCrops).toBe(5);
  });

  it('is kept when its area is larger than the parcel, with a count of these parcels', () => {
    const parcelHa = areaHa(LARGE);
    // Up to the next hundredth, which is above the exact area but equal to it after rounding.
    const rounded = Math.round(parcelHa * 100) / 100;
    const areas = [parcelHa + 1, parcelHa + 0.01, rounded];
    const parcels = resolve(...areas.map((area) => parsed({ ...VALID, area_dec: area }, LARGE)));
    expect(parcels.map(({ crop }) => crop?.cultivatedAreaHa)).toEqual(areas);
    expect(checkParcels(parcels, undefined, [])).toMatchObject({
      largerCropAreas: 2,
      unusableCrops: 0,
    });
  });
});

describe('column names in capital letters', () => {
  it('are read like those in small letters', () => {
    const attributes = {
      FARM_ID: 'RO900000005',
      JUDET: 'BR',
      COMMUNE: 'Însurăței',
      CROP_CODE: 108,
      YEAR: 2026,
      AREA_DEC: 1.5,
    };
    const parcels = resolve(parsed(attributes));
    expect(only(parcels)).toMatchObject({
      county: { source: 'file', value: 'Brăila' },
      locality: { source: 'file', value: 'Însurăței' },
      crop: { type: 'corn', seasonYear: 2026, cultivatedAreaHa: 1.5 },
    });
    expect(checkParcels(parcels, RO_1, []).otherRoCodes).toEqual(['RO900000005']);
  });
});

describe('the answers of the user', () => {
  const missing = parsed();
  const complete = parsed({ judet: 'BR', commune: 'Însurăței' });

  it('fill every parcel that misses the value and no other', () => {
    const parcels = answered(resolve(missing, complete, missing, parsed({}, polygon(INSIDE))), {
      county: answerAll<County>(NO_ANSWER, 'Galați'),
      locality: answerAll<string>(NO_ANSWER, ' Tecuci '),
    });
    expect(localities(parcels)).toEqual(['Tecuci', 'Însurăței', 'Tecuci', 'Căzănești']);
    expect(parcels.map(({ county }) => county.value)).toEqual([
      'Galați',
      'Brăila',
      'Galați',
      'Ialomița',
    ]);
    expect(parcels[0]?.county.source).toBe('user');
  });

  it('leave the other value missing', () => {
    const parcels = answered(resolve(missing), { county: answerAll<County>(NO_ANSWER, 'Galați') });
    expect(only(parcels)).toMatchObject({ county: { value: 'Galați' }, locality: FROM_USER });
  });

  it.each(['', '   '])('count as missing for the text %j', (text) => {
    const parcels = resolve(missing);
    expect(localities(answered(parcels, { locality: answerAll<string>(NO_ANSWER, text) }))).toEqual(
      [null],
    );
  });

  it('change one parcel, also when another one has the same number', () => {
    const locality = answerOne<string>(answerAll<string>(NO_ANSWER, 'Tecuci'), 1, 'Galați');
    const parcels = answered(resolve(missing, missing, missing), { locality });
    expect(localities(parcels)).toEqual(['Tecuci', 'Galați', 'Tecuci']);
  });

  it('never change a value from the file or a block', () => {
    const locality = answerOne<string>(answerOne<string>(NO_ANSWER, 0, 'Galați'), 1, 'Galați');
    const parcels = answered(resolve(complete, parsed({}, polygon(INSIDE))), { locality });
    expect(localities(parcels)).toEqual(['Însurăței', 'Căzănești']);
  });

  it('keep the own value of a parcel when the common one changes later', () => {
    const own = answerOne<string>(answerAll<string>(NO_ANSWER, 'Tecuci'), 0, 'Galați');
    const parcels = answered(resolve(missing, missing), { locality: answerAll(own, 'Brăila') });
    expect(localities(parcels)).toEqual(['Galați', 'Brăila']);
  });

  it.each(['', '  '])('replace the own value %j by the next common one', (cleared) => {
    const own = answerOne<string>(answerAll<string>(NO_ANSWER, 'Tecuci'), 0, cleared);
    const parcels = resolve(missing, missing);
    expect(localities(answered(parcels, { locality: own }))).toEqual([null, 'Tecuci']);
    const next = answerAll(own, 'Brăila');
    expect(localities(answered(parcels, { locality: next }))).toEqual(['Brăila', 'Brăila']);
  });

  it('keep the text as typed for the field', () => {
    const locality = answerOne<string>(answerAll<string>(NO_ANSWER, 'Tecuci'), 1, 'Vadu ');
    expect(answerFor(locality, 0)).toBe('Tecuci');
    expect(answerFor(locality, 1)).toBe('Vadu ');
  });
});

const RO_1: RoIdentifier = {
  id: 'ro-01',
  code: 'RO900000001',
  owner: { kind: 'company', id: 'company-01' },
};
const RO_5: RoIdentifier = { ...RO_1, id: 'ro-05', code: 'RO900000005' };

describe('the valid RO codes of a file', () => {
  const codesOf = (...farmIds: AttributeValue[]) =>
    roCodesIn(farmIds.map((farm_id) => parsed({ farm_id })));

  it('are corrected and named once each, in the order of the file', () => {
    expect(codesOf(' ro900000098 ', 'RO900000097', 'RO900000098')).toEqual([
      'RO900000098',
      'RO900000097',
    ]);
  });

  it('leave out blank and invalid cells', () => {
    expect(codesOf(null, '', '  ', 'ABC', 'RO90000000', 900000098, 'RO900000098')).toEqual([
      'RO900000098',
    ]);
  });

  it('are absent without the column', () => {
    expect(roCodesIn([parsed({ nume: 'RO900000098' })])).toEqual([]);
  });

  it('are read from a column in capital letters', () => {
    expect(roCodesIn([parsed({ FARM_ID: 'RO900000098' })])).toEqual(['RO900000098']);
  });
});

describe('the RO codes in the file', () => {
  const codes = (farmIds: AttributeValue[], chosen: RoIdentifier | undefined = RO_1) =>
    checkParcels(resolve(...farmIds.map((farm_id) => parsed({ farm_id }))), chosen, [])
      .otherRoCodes;

  it('of demo-braila-apia.zip differ from RO900000001 and not from RO900000005', async () => {
    const parcels = await sample('demo-braila-apia.zip');
    expect(checkParcels(parcels, RO_1, []).otherRoCodes).toEqual(['RO900000005']);
    expect(checkParcels(parcels, RO_5, []).otherRoCodes).toEqual([]);
  });

  it('are named once each, without the chosen one', () => {
    expect(
      codes(['RO900000007', 'RO900000001', 'RO900000005', 'RO900000007', 'RO900000005']),
    ).toEqual(['RO900000007', 'RO900000005']);
  });

  it.each([[null], [''], ['900000005'], ['RO90000000'], [900000005]])(
    'are ignored for the value %j',
    (farmId) => {
      expect(codes([farmId])).toEqual([]);
    },
  );

  it('can have more than nine digits', () => {
    expect(codes(['RO9000000055'])).toEqual(['RO9000000055']);
  });

  it('are corrected before they are compared', () => {
    expect(codes([' ro900000001 ', 'ro900000005', 'RO900000005'])).toEqual(['RO900000005']);
  });

  it('are not compared while no RO identifier is chosen', () => {
    const parcels = resolve(parsed({ farm_id: 'RO900000005' }));
    expect(checkParcels(parcels, undefined, []).otherRoCodes).toEqual([]);
  });
});

describe('the numbers that the RO identifier already has', () => {
  const numbered = (...numbers: string[]) =>
    resolve(...numbers.map((number) => parsed({}, polygon(OUTSIDE), number)));
  const stored = (roIdentifierId: string, ...numbers: string[]) =>
    numbers.map((number) => ({ roIdentifierId, number }) as Parcel);

  it('are counted for this RO identifier only', () => {
    const parcels = numbered('1', '2', '3', '4');
    expect(checkParcels(parcels, RO_1, stored('ro-01', '2', '4', '9')).knownNumbers).toBe(2);
    expect(checkParcels(parcels, RO_5, stored('ro-01', '2', '4', '9')).knownNumbers).toBe(0);
    expect(checkParcels(parcels, undefined, stored('ro-01', '2')).knownNumbers).toBe(0);
  });

  it('count each parcel of the file, also when a number repeats there', () => {
    expect(checkParcels(numbered('7', '7', '8'), RO_1, stored('ro-01', '7')).knownNumbers).toBe(2);
  });

  it('include row numbers, when the same file is chosen again', async () => {
    const parcels = await sample('demo-ialomita-stereo70.zip');
    const earlier = stored('ro-01', ...parcels.map(({ number }) => number));
    expect(checkParcels(parcels, RO_1, [...demoParcels, ...earlier]).knownNumbers).toBe(4);
    expect(checkParcels(parcels, RO_1, demoParcels).knownNumbers).toBe(0);
  });
});

describe('the warnings about the parcels', () => {
  const NOTHING = { otherRoCodes: [], unusableCrops: 0, largerCropAreas: 0, knownNumbers: 0 };
  const texts = (check: Partial<ReturnType<typeof checkParcels>>) =>
    parcelWarningTexts({ ...NOTHING, ...check }, RO_1.code, t);

  it('are absent when nothing is doubtful', () => {
    expect(texts({})).toEqual([]);
  });

  it('name the other RO codes and the chosen one', () => {
    expect(texts({ otherRoCodes: ['RO900000005', 'RO900000007'] })).toEqual([
      'Codul APIA (RO) din fișier (RO900000005, RO900000007) diferă de cel ales (RO900000001).',
    ]);
  });

  it.each([
    [
      1,
      '1 parcelă are un cod de cultură cunoscut, dar anul sau suprafața declarată lipsește sau nu este validă. Parcela rămâne fără cultură.',
    ],
    [
      5,
      '5 parcele au un cod de cultură cunoscut, dar anul sau suprafața declarată lipsește sau nu este validă. Parcelele rămân fără cultură.',
    ],
    [
      20,
      '20 de parcele au un cod de cultură cunoscut, dar anul sau suprafața declarată lipsește sau nu este validă. Parcelele rămân fără cultură.',
    ],
  ])('say that the crop of %i parcels cannot be used', (unusableCrops, text) => {
    expect(texts({ unusableCrops })).toEqual([text]);
  });

  it.each([
    [1, '1 parcelă are o suprafață cultivată declarată mai mare decât suprafața ei.'],
    [2, '2 parcele au o suprafață cultivată declarată mai mare decât suprafața lor.'],
    [20, '20 de parcele au o suprafață cultivată declarată mai mare decât suprafața lor.'],
  ])('say that the crop of %i parcels is too large', (largerCropAreas, text) => {
    expect(texts({ largerCropAreas })).toEqual([text]);
  });

  it.each([
    [1, '1 parcelă din fișier are un număr care există deja la acest cod APIA (RO).'],
    [2, '2 parcele din fișier au numere care există deja la acest cod APIA (RO).'],
    [20, '20 de parcele din fișier au numere care există deja la acest cod APIA (RO).'],
  ])('say that %i numbers are known', (knownNumbers, text) => {
    expect(texts({ knownNumbers })).toEqual([text]);
  });

  it('come together when several apply', () => {
    const check = {
      otherRoCodes: ['RO900000005'],
      unusableCrops: 1,
      largerCropAreas: 1,
      knownNumbers: 1,
    };
    expect(texts(check)).toHaveLength(4);
  });
});
