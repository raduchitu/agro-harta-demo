import type { PhysicalBlock } from '@/domain/types';
import type { PolygonLayer, PolygonStyle } from '../adapter';
import { SELECTION_HIGHLIGHT } from './highlight';

/** Dashed yellow outline, visible on satellite images and distinct from parcels. */
export const BLOCK_STYLE: PolygonStyle = {
  fill: '#facc15',
  fillOpacity: 0.08,
  stroke: '#facc15',
  strokeWidth: 2,
};

export function physicalBlocksLayer(blocks: PhysicalBlock[], visible: boolean): PolygonLayer {
  return {
    id: 'physicalBlocks',
    features: blocks.map(({ id, geometry }) => ({ id, geometry, style: BLOCK_STYLE })),
    visible,
    interactive: true,
    dashed: true,
    highlight: SELECTION_HIGHLIGHT,
    legend: [{ label: 'mapExplorer:layers.physicalBlocks', style: BLOCK_STYLE }],
  };
}
