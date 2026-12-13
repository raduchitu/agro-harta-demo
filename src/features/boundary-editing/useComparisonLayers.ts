import type { PolygonLayer } from '@/map';

const NO_LAYERS: PolygonLayer[] = [];

// TODO(3.3): original outline, added and removed land, memoised. The edit draft is shared with
// EditToolbar and GeometryTab through a small store inside this feature folder.
export function useComparisonLayers(): PolygonLayer[] {
  return NO_LAYERS;
}
