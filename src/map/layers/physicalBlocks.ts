import type { PhysicalBlock } from '@/domain/types';
import type { HighlightStyle, PolygonLayer, PolygonStyle } from '../adapter';

/** Dashed yellow outline, visible on satellite images and distinct from parcels. */
export const BLOCK_STYLE: PolygonStyle = {
  fill: '#facc15',
  fillOpacity: 0.08,
  stroke: '#facc15',
  strokeWidth: 2,
};

/** Cyan, unlike the block, parcel and insurance colours. Wide, to show around the parcels. */
const BLOCK_HIGHLIGHT: HighlightStyle = { stroke: '#22d3ee', strokeWidth: 5 };

export function physicalBlocksLayer(blocks: PhysicalBlock[], visible: boolean): PolygonLayer {
  return {
    id: 'physicalBlocks',
    features: blocks.map(({ id, geometry }) => ({ id, geometry, style: BLOCK_STYLE })),
    visible,
    interactive: true,
    dashed: true,
    highlight: BLOCK_HIGHLIGHT,
    legend: [{ label: 'mapExplorer:layers.physicalBlocks', style: BLOCK_STYLE }],
  };
}
