import { useCallback, useMemo, useState } from 'react';
import { EditToolbar } from '@/features/boundary-editing/EditToolbar';
import { useComparisonLayers } from '@/features/boundary-editing/useComparisonLayers';
import { ClientTree } from '@/features/clients/ClientTree';
import { useInsuranceLayers } from '@/features/insurance/useInsuranceLayers';
import { BlockDetails } from '@/features/map-explorer/BlockDetails';
import { ExplorerMap } from '@/features/map-explorer/ExplorerMap';
import { LayerControls } from '@/features/map-explorer/LayerControls';
import { MapExplorerLayout } from '@/features/map-explorer/MapExplorerLayout';
import { ParcelTable } from '@/features/map-explorer/ParcelTable';
import { ParcelPanel } from '@/features/parcel-details/ParcelPanel';
import type { BaseMap } from '@/map';
import { useUi } from '@/store';
import { PARCEL_TABS } from '../parcelTabs';

export function MapExplorerScreen() {
  // Local state, so that leaving the screen resets the base map and opens the panel again.
  const [baseMap, setBaseMap] = useState<BaseMap>('satellite');
  const [rightOpen, setRightOpen] = useState(true);
  const openRightPanel = useCallback(() => {
    setRightOpen(true);
  }, []);
  const selectedBlockId = useUi((state) => state.selectedBlockId);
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
          onBlockClick={openRightPanel}
        />
      }
      right={
        selectedBlockId ? (
          <BlockDetails blockId={selectedBlockId} />
        ) : (
          <ParcelPanel tabs={PARCEL_TABS} />
        )
      }
      bottom={<ParcelTable />}
      rightOpen={rightOpen}
      onRightOpenChange={setRightOpen}
    />
  );
}
