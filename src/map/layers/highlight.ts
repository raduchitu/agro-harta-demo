import type { HighlightStyle } from '../adapter';

/**
 * The outline of the selected block or parcel; only one of them is selected at a time.
 * Cyan, unlike the block, parcel and insurance colours. Wide, to show around the parcels.
 */
export const SELECTION_HIGHLIGHT: HighlightStyle = { stroke: '#22d3ee', strokeWidth: 5 };
