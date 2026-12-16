import { useEffect, useMemo } from 'react';
import { comparisonLayers, type PolygonLayer } from '@/map';
import { useUi } from '@/store';
import { NO_COMPARISON, useComparisonStore } from './comparisonStore';
import { useComparison } from './useComparison';

/** The comparison of the selected parcel. Supplied also while it is off. */
export function useComparisonLayers(): PolygonLayer[] {
  const selectedParcelId = useUi((state) => state.selectedParcelId);
  const on = useComparisonStore(({ openEdit, switchedOn }) => openEdit !== null || switchedOn);
  const comparison = useComparison(on ? selectedParcelId : null);

  // This hook lives as long as the map screen. Leaving it loses the draft and turns the switch off.
  useEffect(
    () => () => {
      useComparisonStore.setState(NO_COMPARISON);
    },
    [],
  );

  return useMemo(() => comparisonLayers(comparison), [comparison]);
}
