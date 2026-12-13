import type { PolygonLayer } from '@/map';

const NO_LAYERS: PolygonLayer[] = [];

// TODO(2.5): implement insuranceLayer in map/layers/insurance.ts and memoise its result here.
export function useInsuranceLayers(): PolygonLayer[] {
  return NO_LAYERS;
}
