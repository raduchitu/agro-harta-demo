import type { Polygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import type { AreaDiff } from '@/gis/areaDiff';
import { COMPARISON_STYLE, comparisonLayers } from '@/map/layers/comparison';
import { legendEntries } from '@/map/layers/legend';

const square = (west: number): Polygon => ({
  type: 'Polygon',
  coordinates: [
    [
      [west, 44],
      [west + 0.01, 44],
      [west + 0.01, 44.01],
      [west, 44],
    ],
  ],
});
const ORIGINAL = square(26);
const ADDED = square(26.1);
const REMOVED = square(26.2);
const DIFF: AreaDiff = {
  originalHa: 4,
  modifiedHa: 4,
  differenceHa: 0,
  added: ADDED,
  removed: REMOVED,
};

const IDS = ['comparisonOriginal', 'comparisonAdded', 'comparisonRemoved'];
const LABELS = [
  'boundaryEditing:comparison.original',
  'boundaryEditing:comparison.added',
  'boundaryEditing:comparison.removed',
];
const STATES = [
  ['hidden', null],
  ['without overlays', { original: ORIGINAL, diff: null }],
  ['complete', { original: ORIGINAL, diff: DIFF }],
] as const;

type Comparison = Parameters<typeof comparisonLayers>[0];
const geometriesOf = (comparison: Comparison) =>
  comparisonLayers(comparison).map(({ features }) => features.map(({ geometry }) => geometry));

describe('the comparison layers', () => {
  it.each(STATES)('are the same three and never take a click while %s', (_state, comparison) => {
    const layers = comparisonLayers(comparison);
    expect(layers.map(({ id }) => id)).toEqual(IDS);
    for (const layer of layers) {
      expect(layer.interactive).toBe(false);
      expect(layer.visible).toBe(comparison !== null);
      expect(layer).not.toHaveProperty('highlight');
    }
  });

  it('draw the imported boundary, the added and the removed land', () => {
    expect(geometriesOf({ original: ORIGINAL, diff: DIFF })).toEqual([
      [ORIGINAL, ORIGINAL],
      [ADDED],
      [REMOVED],
    ]);
  });

  it('draw no land that was not added or not removed', () => {
    expect(geometriesOf({ original: ORIGINAL, diff: { ...DIFF, removed: null } })).toEqual([
      [ORIGINAL, ORIGINAL],
      [ADDED],
      [],
    ]);
  });

  it('draw only the imported boundary without a difference', () => {
    expect(geometriesOf({ original: ORIGINAL, diff: null })).toEqual([
      [ORIGINAL, ORIGINAL],
      [],
      [],
    ]);
  });

  it.each(STATES)('have their legend entries only while visible: %s', (_state, comparison) => {
    const labels = legendEntries(comparisonLayers(comparison)).map(({ label }) => label);
    expect(labels).toEqual(comparison ? LABELS : []);
  });

  it('draw the topmost feature in the style that the legend explains', () => {
    for (const { features, legend } of comparisonLayers({ original: ORIGINAL, diff: DIFF })) {
      expect(features.slice(-1).map(({ style }) => style)).toEqual(
        legend.map(({ style }) => style),
      );
    }
  });

  it('are a solid line on a wider dark one without a fill, and two fills without a line', () => {
    const layers = comparisonLayers({ original: ORIGINAL, diff: DIFF });
    expect(layers.map(({ dashed }) => dashed)).toEqual([false, false, false]);
    const { originalEdge, original, added, removed } = COMPARISON_STYLE;
    expect(layers[0]?.features.map(({ style }) => style)).toEqual([originalEdge, original]);
    expect(originalEdge.strokeWidth).toBeGreaterThan(original.strokeWidth);
    expect([originalEdge.fillOpacity, original.fillOpacity]).toEqual([0, 0]);
    expect([added.strokeWidth, removed.strokeWidth]).toEqual([0, 0]);
    expect(added.fill).not.toBe(removed.fill);
  });
});
