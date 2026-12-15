import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { effectiveGeometry } from '@/domain/parcel';
import { EditToolbar } from '@/features/boundary-editing/EditToolbar';
import { useComparisonLayers } from '@/features/boundary-editing/useComparisonLayers';
import { ClientTree } from '@/features/clients/ClientTree';
import { useInsuranceLayers } from '@/features/insurance/useInsuranceLayers';
import { BlockDetails } from '@/features/map-explorer/BlockDetails';
import { ExplorerMap } from '@/features/map-explorer/ExplorerMap';
import { LayerControls } from '@/features/map-explorer/LayerControls';
import { MapExplorerLayout } from '@/features/map-explorer/MapExplorerLayout';
import { ParcelTable, type ParcelTableHandle } from '@/features/map-explorer/ParcelTable';
import { ParcelPanel } from '@/features/parcel-details/ParcelPanel';
import { parcelView, type BaseMap, type ParcelView } from '@/map';
import { NO_PARCEL_FILTERS, useScopedData, useUi } from '@/store';
import { LeaveEditDialog } from '../LeaveEditDialog';
import { PARCEL_TABS } from '../parcelTabs';

export function MapExplorerScreen() {
  // Local state, so that leaving the screen resets the base map and opens the panels again.
  const [baseMap, setBaseMap] = useState<BaseMap>('satellite');
  const [rightOpen, setRightOpen] = useState(true);
  const [bottomOpen, setBottomOpen] = useState(true);
  const [rowView, setRowView] = useState<ParcelView | null>(null);
  const table = useRef<ParcelTableHandle>(null);
  const { parcels } = useScopedData();
  const selectParcel = useUi((state) => state.selectParcel);
  const setLayerVisible = useUi((state) => state.setLayerVisible);
  const setParcelFilters = useUi((state) => state.setParcelFilters);
  const boundaryEditOpen = useUi((state) => state.boundaryEditOpen);
  const setBoundaryEditOpen = useUi((state) => state.setBoundaryEditOpen);

  const openRightPanel = useCallback(() => {
    setRightOpen(true);
  }, []);
  const showClickedParcel = useCallback((parcelId: string) => {
    setRightOpen(true);
    table.current?.reveal(parcelId);
  }, []);
  const selectRow = (parcelId: string) => {
    setLayerVisible('parcels', true);
    selectParcel(parcelId);
    setRightOpen(true);
    const parcel = parcels.find(({ id }) => id === parcelId);
    if (parcel) setRowView(parcelView(effectiveGeometry(parcel)));
  };

  // The filters are in the store, so that an account switch and a reset clear them. An edit ends
  // with the map, so its flag must not lock the next screen.
  useEffect(
    () => () => {
      setParcelFilters(NO_PARCEL_FILTERS);
      setBoundaryEditOpen(false);
    },
    [setParcelFilters, setBoundaryEditOpen],
  );

  const selectedBlockId = useUi((state) => state.selectedBlockId);
  const insuranceLayers = useInsuranceLayers();
  const comparisonLayers = useComparisonLayers();
  const extraLayers = useMemo(
    () => [...insuranceLayers, ...comparisonLayers],
    [insuranceLayers, comparisonLayers],
  );
  // `inert` stops the mouse and the keyboard, also the click on a table row.
  const lockStyle = boundaryEditOpen ? 'opacity-50' : '';
  return (
    <>
      <MapExplorerLayout
        left={
          <>
            <div inert={boundaryEditOpen} className={lockStyle}>
              <ClientTree />
            </div>
            <LayerControls
              extraLayers={extraLayers}
              baseMap={baseMap}
              onBaseMapChange={setBaseMap}
              layersLocked={boundaryEditOpen}
            />
          </>
        }
        map={
          <ExplorerMap
            baseMap={baseMap}
            extraLayers={extraLayers}
            overlay={(adapter) => <EditToolbar adapter={adapter} />}
            onBlockClick={openRightPanel}
            onParcelClick={showClickedParcel}
            rowView={rowView}
          />
        }
        right={
          selectedBlockId ? (
            <BlockDetails blockId={selectedBlockId} />
          ) : (
            <ParcelPanel tabs={PARCEL_TABS} />
          )
        }
        bottom={
          <div inert={boundaryEditOpen} className={`h-full ${lockStyle}`}>
            <ParcelTable ref={table} open={bottomOpen} onRowClick={selectRow} />
          </div>
        }
        rightOpen={rightOpen}
        onRightOpenChange={setRightOpen}
        bottomOpen={bottomOpen}
        onBottomOpenChange={setBottomOpen}
      />
      <LeaveEditDialog />
    </>
  );
}
