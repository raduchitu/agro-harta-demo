/** Bottom to top. Adapters stack layers in this order, whatever the order of the calls (AD-3). */
export const LAYER_ORDER = [
  'physicalBlocks',
  'parcels',
  'insurance',
  'comparisonOriginal',
  'comparisonAdded',
  'comparisonRemoved',
] as const;

export type MapLayerId = (typeof LAYER_ORDER)[number];
