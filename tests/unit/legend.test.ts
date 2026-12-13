import { describe, expect, it } from 'vitest';
import type { PolygonLayer, PolygonStyle } from '@/map/adapter';
import { legendEntries } from '@/map/layers/legend';
import { parcelsLayer } from '@/map/layers/parcels';
import { physicalBlocksLayer } from '@/map/layers/physicalBlocks';

const style = (fill: string): PolygonStyle => ({
  fill,
  fillOpacity: 0.5,
  stroke: '#000000',
  strokeWidth: 1,
});

const threeEntries: PolygonLayer = {
  id: 'insurance',
  features: [],
  visible: true,
  interactive: false,
  dashed: false,
  legend: [
    { label: 'mapExplorer:layers.insurance', style: style('#00ff00') },
    { label: 'mapExplorer:layers.parcels', style: style('#ff0000') },
    { label: 'mapExplorer:layers.physicalBlocks', style: style('#ff8800') },
  ],
};

const labels = (layers: PolygonLayer[]) => legendEntries(layers).map(({ label }) => label);

describe('legendEntries', () => {
  it.each([
    [true, true, ['mapExplorer:layers.physicalBlocks', 'mapExplorer:layers.parcels']],
    [false, true, ['mapExplorer:layers.parcels']],
    [true, false, ['mapExplorer:layers.physicalBlocks']],
    [false, false, []],
  ])('with blocks %s and parcels %s lists only the visible layers', (blocks, parcels, expected) => {
    const layers = [physicalBlocksLayer([], blocks), parcelsLayer([], [], parcels)];
    expect(labels(layers)).toEqual(expected);
  });

  it('lists every entry of a layer that supplies several', () => {
    expect(legendEntries([threeEntries]).map((entry) => entry.style.fill)).toEqual([
      '#00ff00',
      '#ff0000',
      '#ff8800',
    ]);
  });

  it('lists no entry of a hidden layer that supplies several', () => {
    expect(legendEntries([{ ...threeEntries, visible: false }])).toEqual([]);
  });

  it('marks the entries of a dashed layer only', () => {
    const layers = [physicalBlocksLayer([], true), parcelsLayer([], [], true)];
    expect(legendEntries(layers).map(({ dashed }) => dashed)).toEqual([true, false]);
  });
});
