import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  boundsOf,
  MapView,
  parcelsLayer,
  physicalBlocksLayer,
  useIsDemoMap,
  type BaseMap,
  type MapAdapter,
  type ParcelView,
  type PolygonLayer,
} from '@/map';
import { useFilteredParcels, usePhysicalBlocks, useScopedData, useUi } from '@/store';
import { MapLegend } from './MapLegend';

interface ExplorerMapProps {
  baseMap: BaseMap;
  /** Layers owned by other features. Must be memoised. */
  extraLayers: PolygonLayer[];
  /** Controls that need the adapter, such as the boundary editor. */
  overlay: (adapter: MapAdapter) => ReactNode;
  /** Called for each click on a physical block, also when it is already selected. */
  onBlockClick: () => void;
  /** Called for each click on a parcel, also when it is already selected. */
  onParcelClick: (parcelId: string) => void;
  /** From a click on a table row. The map moves for each new object, even with the same values. */
  rowView: ParcelView | null;
}

/** The map with the physical blocks and the user's parcels, narrowed by the client tree. */
export function ExplorerMap({
  baseMap,
  extraLayers,
  overlay,
  onBlockClick,
  onParcelClick,
  rowView,
}: ExplorerMapProps) {
  const { t } = useTranslation('mapExplorer');
  const blocks = usePhysicalBlocks();
  const { crops } = useScopedData();
  const parcels = useFilteredParcels();
  const clientFilter = useUi((state) => state.clientFilter);
  const visibleLayers = useUi((state) => state.visibleLayers);
  const selectedBlockId = useUi((state) => state.selectedBlockId);
  const selectedParcelId = useUi((state) => state.selectedParcelId);
  const selectBlock = useUi((state) => state.selectBlock);
  const selectParcel = useUi((state) => state.selectParcel);
  const askBeforeDiscard = useUi((state) => state.askBeforeDiscard);
  const [adapter, setAdapter] = useState<MapAdapter | null>(null);
  const isDemoMap = useIsDemoMap();

  const layers = useMemo(
    () => [
      physicalBlocksLayer(blocks, visibleLayers.physicalBlocks),
      parcelsLayer(parcels, crops, visibleLayers.parcels),
      ...extraLayers,
    ],
    [blocks, parcels, crops, visibleLayers, extraLayers],
  );
  // Original boundaries, so that saving an edit does not move the map.
  const bounds = useMemo(
    () => boundsOf(parcels.map(({ geometryOriginal }) => geometryOriginal)),
    [parcels],
  );

  useEffect(() => {
    adapter?.setSelection('physicalBlocks', selectedBlockId);
  }, [adapter, selectedBlockId]);

  useEffect(() => {
    adapter?.setSelection('parcels', selectedParcelId);
    adapter?.setSelection('insurance', selectedParcelId);
  }, [adapter, selectedParcelId]);

  useEffect(() => {
    if (rowView) adapter?.fitBounds(rowView.bounds, rowView.maxZoom);
  }, [adapter, rowView]);

  useEffect(
    () =>
      adapter?.onClick((click) => {
        if (!click) {
          askBeforeDiscard(null, () => {
            selectBlock(null);
            selectParcel(null);
          });
        } else if (click.layerId === 'physicalBlocks') {
          askBeforeDiscard(null, () => {
            selectBlock(click.featureId);
            onBlockClick();
          });
        } else if (click.layerId === 'parcels' || click.layerId === 'insurance') {
          // The coverage layer lies above the parcels and has the same feature ids.
          askBeforeDiscard(click.featureId, () => {
            selectParcel(click.featureId);
            onParcelClick(click.featureId);
          });
        }
      }),
    [adapter, selectBlock, selectParcel, askBeforeDiscard, onBlockClick, onParcelClick],
  );

  return (
    <div className="relative h-full">
      <MapView
        baseMap={baseMap}
        layers={layers}
        bounds={bounds}
        // Two clients can have the same parcels, so each selection must fit the map by itself.
        fitTrigger={clientFilter}
        label={t('mapLabel')}
        onReady={setAdapter}
      />
      <div className="absolute top-3 left-3 flex flex-col items-start gap-2">
        {isDemoMap && (
          <span
            className="rounded bg-amber-100 px-2 py-1 text-xs font-medium text-amber-900 shadow"
            title={t('demoMapHint')}
          >
            {t('demoMap')}
          </span>
        )}
        {visibleLayers.parcels && (
          <span className="rounded bg-white px-2 py-1 text-xs text-stone-700 shadow" role="status">
            {t('visibleParcels', { count: parcels.length })}
          </span>
        )}
        {adapter && overlay(adapter)}
      </div>
      {/* Above the scale bar; the map's other corners are taken. */}
      <div className="absolute bottom-10 left-3">
        <MapLegend layers={layers} />
      </div>
    </div>
  );
}
