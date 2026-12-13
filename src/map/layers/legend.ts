import type { LegendItem, PolygonLayer } from '../adapter';

export interface LegendEntry extends LegendItem {
  dashed: boolean;
}

/** The legend entries of the visible layers, in the order of the layers. */
export function legendEntries(layers: PolygonLayer[]): LegendEntry[] {
  return layers
    .filter(({ visible }) => visible)
    .flatMap(({ legend, dashed }) => legend.map((item) => ({ ...item, dashed })));
}
