import { useMemo, useState } from 'react';
import { EditToolbar } from '@/features/boundary-editing/EditToolbar';
import { useComparisonLayers } from '@/features/boundary-editing/useComparisonLayers';
import { ClientTree } from '@/features/clients/ClientTree';
import { useInsuranceLayers } from '@/features/insurance/useInsuranceLayers';
import { ExplorerMap } from '@/features/map-explorer/ExplorerMap';
import { LayerControls } from '@/features/map-explorer/LayerControls';
import { MapExplorerLayout } from '@/features/map-explorer/MapExplorerLayout';
import { ParcelTable } from '@/features/map-explorer/ParcelTable';
import { ParcelPanel } from '@/features/parcel-details/ParcelPanel';
import type { BaseMap } from '@/map';
import { PARCEL_TABS } from '../parcelTabs';

export function MapExplorerScreen() {
  // Local state, so that leaving the screen resets the base map.
  const [baseMap, setBaseMap] = useState<BaseMap>('satellite');
  const insuranceLayers = useInsuranceLayers();
  const comparisonLayers = useComparisonLayers();
  const extraLayers = useMemo(
    () => [...insuranceLayers, ...comparisonLayers],
    [insuranceLayers, comparisonLayers],
  );
  return (
    <MapExplorerLayout
      left={
        <>
          <ClientTree />
          <LayerControls extraLayers={extraLayers} baseMap={baseMap} onBaseMapChange={setBaseMap} />
        </>
      }
      map={
        <ExplorerMap
          baseMap={baseMap}
          extraLayers={extraLayers}
          overlay={(adapter) => <EditToolbar adapter={adapter} />}
        />
      }
      right={<ParcelPanel tabs={PARCEL_TABS} />}
      bottom={<ParcelTable />}
    />
  );
}
