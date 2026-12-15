import { useMemo } from 'react';
import { insuranceLayer, type PolygonLayer } from '@/map';
import { useFilteredParcels, useParcelSummaries, useUi } from '@/store';

/** The coverage layer for the parcels under the selected client. Supplied also while it is off. */
export function useInsuranceLayers(): PolygonLayer[] {
  const parcels = useFilteredParcels();
  const summaries = useParcelSummaries();
  const visible = useUi((state) => state.visibleLayers.insurance);
  return useMemo(() => {
    // From the summaries, like the status column of the table, so the two cannot disagree.
    const statuses = new Map(summaries.map(({ id, status }) => [id, status]));
    // The filtered parcels are part of the scoped ones, so each of them has a summary.
    return [insuranceLayer(parcels, ({ id }) => statuses.get(id) ?? 'uninsured', visible)];
  }, [parcels, summaries, visible]);
}
