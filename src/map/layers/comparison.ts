import type { AreaGeometry } from '@/domain/types';
import type { AreaDiff } from '@/gis/areaDiff';
import type { LegendLabel, PolygonLayer, PolygonStyle } from '../adapter';

const fillOnly = (fill: string): PolygonStyle => ({
  fill,
  // Weak enough to show the saved boundary, which lies below during an edit.
  fillOpacity: 0.4,
  stroke: fill,
  // An added point that was not moved gives a sliver of land, which an outline would make visible.
  strokeWidth: 0,
});

const lineOnly = (stroke: string, strokeWidth: number): PolygonStyle => ({
  fill: stroke,
  fillOpacity: 0,
  stroke,
  strokeWidth,
});

/**
 * Chosen by eye on the three base maps, the fills over every crop and coverage colour. No single
 * line colour shows on every background, so the white line lies on a wider black one.
 */
export const COMPARISON_STYLE = {
  originalEdge: lineOnly('#000000', 5),
  original: lineOnly('#ffffff', 2.5),
  added: fillOnly('#00ff00'),
  removed: fillOnly('#000080'),
} satisfies Record<string, PolygonStyle>;

interface BoundaryComparison {
  original: AreaGeometry;
  /** `null` while the edited boundary has a shape that cannot be saved. */
  diff: AreaDiff | null;
}

/**
 * The imported boundary, the added and the removed land. Always the three layers, hidden without a
 * comparison: a layer that is added during an edit would cover the edit handles (AD-3).
 */
export function comparisonLayers(comparison: BoundaryComparison | null): PolygonLayer[] {
  const layer = (
    id: 'comparisonOriginal' | 'comparisonAdded' | 'comparisonRemoved',
    geometry: AreaGeometry | null | undefined,
    label: LegendLabel,
    style: PolygonStyle,
    edge?: PolygonStyle,
  ): PolygonLayer => ({
    id,
    // The map draws the features of a layer in this order, so the edge lies below.
    features: geometry
      ? [...(edge ? [{ id: `${id}Edge`, geometry, style: edge }] : []), { id, geometry, style }]
      : [],
    visible: comparison !== null,
    interactive: false,
    dashed: false,
    legend: [{ label, style }],
  });
  const { originalEdge, original, added, removed } = COMPARISON_STYLE;
  const diff = comparison?.diff;
  return [
    layer(
      'comparisonOriginal',
      comparison?.original,
      'boundaryEditing:comparison.original',
      original,
      originalEdge,
    ),
    layer('comparisonAdded', diff?.added, 'boundaryEditing:comparison.added', added),
    layer('comparisonRemoved', diff?.removed, 'boundaryEditing:comparison.removed', removed),
  ];
}
