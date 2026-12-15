import type { Polygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import type { CoverageStatus, Parcel } from '@/domain/types';
import { parcelStyle } from '@/map/layers/cropStyle';
import { SELECTION_HIGHLIGHT } from '@/map/layers/highlight';
import { insuranceLayer } from '@/map/layers/insurance';
import { legendEntries } from '@/map/layers/legend';

const STATUSES: CoverageStatus[] = ['insured', 'uninsured', 'attention'];
/** One parcel for each status, in the same order. */
const PARCELS = generateSeed({ referenceDate: '2026-06-01' }).parcels.slice(0, STATUSES.length);

const statusOf = ({ id }: Parcel): CoverageStatus =>
  STATUSES[PARCELS.findIndex((parcel) => parcel.id === id)] ?? 'uninsured';
const layerOf = (parcels: Parcel[], visible = true) => insuranceLayer(parcels, statusOf, visible);

describe('the coverage layer', () => {
  it('fills each parcel by its status, in the colour that the legend explains', () => {
    const { features, legend } = layerOf(PARCELS);
    expect(features.map(({ id }) => id)).toEqual(PARCELS.map(({ id }) => id));
    expect(features.map(({ style }) => style)).toEqual(legend.map(({ style }) => style));
  });

  it('is green for insured, red for uninsured and orange for attention', () => {
    expect(layerOf(PARCELS).features.map(({ style }) => style.fill)).toEqual([
      '#16a34a',
      '#b00020',
      '#ffa600',
    ]);
  });

  it('gives parcels of each status the outline of the parcel layer', () => {
    const { stroke, strokeWidth } = parcelStyle('wheat');
    for (const { style } of layerOf(PARCELS).features) {
      expect(style).toMatchObject({ stroke, strokeWidth });
    }
  });

  it('draws the edited boundary of a parcel that has one', () => {
    const [edited, unedited] = PARCELS;
    if (!edited || !unedited) throw new Error('No parcels');
    const geometryModified: Polygon = {
      type: 'Polygon',
      coordinates: [
        [
          [26.29, 44.61],
          [26.301, 44.61],
          [26.301, 44.618],
          [26.29, 44.61],
        ],
      ],
    };
    const { features } = layerOf([{ ...edited, geometryModified }, unedited]);
    expect(features.map(({ geometry }) => geometry)).toEqual([
      geometryModified,
      unedited.geometryOriginal,
    ]);
  });

  it('reports clicks and highlights the selected parcel', () => {
    expect(layerOf(PARCELS)).toMatchObject({
      id: 'insurance',
      interactive: true,
      highlight: SELECTION_HIGHLIGHT,
    });
  });

  it.each([
    ['with every status', PARCELS],
    ['without parcels', []],
  ])('explains the three statuses %s', (_case, parcels) => {
    expect(layerOf(parcels).legend.map(({ label }) => label)).toEqual([
      'common:coverage.insured',
      'common:coverage.uninsured',
      'common:coverage.attention',
    ]);
  });

  it('is still supplied while it is hidden, without legend entries', () => {
    const hidden = layerOf(PARCELS, false);
    expect(hidden.visible).toBe(false);
    expect(hidden.features).toHaveLength(PARCELS.length);
    expect(legendEntries([hidden])).toEqual([]);
  });
});
