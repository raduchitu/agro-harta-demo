import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import { CROP_TYPES, type Crop, type CropType, type Parcel } from '@/domain/types';
import { parcelStyle } from '@/map/layers/cropStyle';
import { legendEntries } from '@/map/layers/legend';
import { parcelsLayer } from '@/map/layers/parcels';
import { physicalBlocksLayer } from '@/map/layers/physicalBlocks';

const THIS_YEAR = 2026;
const SEED = generateSeed({ referenceDate: `${String(THIS_YEAR)}-06-01` });

const parcels = (count: number): Parcel[] => SEED.parcels.slice(0, count);
/** One crop for each of the first parcels; `null` leaves a parcel without a crop. */
const cropsFor = (types: (CropType | null)[]): Crop[] =>
  types.flatMap((type, index) =>
    type ? [cropOf(SEED.parcels[index]?.id ?? '', type, THIS_YEAR)] : [],
  );
const cropOf = (
  parcelId: string,
  type: CropType,
  seasonYear: number,
  kind: Crop['kind'] = 'main',
): Crop => ({
  id: `crop-${parcelId}-${String(seasonYear)}-${kind}`,
  parcelId,
  type,
  seasonYear,
  kind,
  cultivatedAreaHa: 1,
  notes: '',
});

const layerOf = (types: (CropType | null)[], visible = true) =>
  parcelsLayer(parcels(types.length), cropsFor(types), visible);
const labelsOf = (types: (CropType | null)[]) => layerOf(types).legend.map(({ label }) => label);

describe('crop colours', () => {
  const styles = [...CROP_TYPES, undefined].map(parcelStyle);

  it('are different for the ten crops and for a parcel without a crop', () => {
    expect(new Set(styles.map(({ fill }) => fill)).size).toBe(11);
  });

  it('keep one parcel outline', () => {
    for (const { stroke, strokeWidth } of styles) {
      expect({ stroke, strokeWidth }).toEqual({ stroke: '#f21bd8', strokeWidth: 1.5 });
    }
  });

  it('follow the current crop of each parcel', () => {
    const [first, second] = parcels(2);
    if (!first || !second) throw new Error('No parcels');
    const crops = [
      cropOf(first.id, 'wheat', THIS_YEAR),
      cropOf(first.id, 'corn', THIS_YEAR, 'second'),
      cropOf(first.id, 'barley', THIS_YEAR - 1),
    ];
    const { features, legend } = parcelsLayer([first, second], crops, true);
    expect(features.map(({ style }) => style)).toEqual([
      parcelStyle('corn'),
      parcelStyle(undefined),
    ]);
    expect(legend.map(({ style }) => style)).toEqual(features.map(({ style }) => style));
  });
});

describe('the legend of the parcel layer', () => {
  it('lists each current crop once, in the order of the crop types', () => {
    expect(labelsOf(['barley', 'wheat', 'barley', 'corn'])).toEqual([
      'common:crop.wheat',
      'common:crop.corn',
      'common:crop.barley',
    ]);
  });

  it('ends with an entry for parcels without a crop, if there are any', () => {
    expect(labelsOf([null, 'wheat', null])).toEqual(['common:crop.wheat', 'parcelDetails:noCrop']);
  });

  it('ignores the crops of parcels outside the layer', () => {
    expect(parcelsLayer(parcels(1), cropsFor(['wheat', 'corn']), true).legend).toHaveLength(1);
  });

  it('is empty without parcels', () => {
    expect(labelsOf([])).toEqual([]);
  });

  it('follows the blocks with solid samples, and is hidden with its layer', () => {
    const blocks = physicalBlocksLayer([], true);
    const entries = (visible: boolean) =>
      legendEntries([blocks, layerOf(['wheat', null], visible)]).map(({ dashed }) => dashed);
    expect(entries(true)).toEqual([true, false, false]);
    expect(entries(false)).toEqual([true]);
  });
});
