import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  boundsOf,
  IS_DEMO_MAP,
  MapView,
  parcelsLayer,
  physicalBlocksLayer,
  type BaseMap,
  type MapAdapter,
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
}

/** The map with the physical blocks and the user's parcels, narrowed by the client tree. */
// TODO(1.5): highlight the selected parcel, as for the blocks.
export function ExplorerMap({ baseMap, extraLayers, overlay, onBlockClick }: ExplorerMapProps) {
  const { t } = useTranslation('mapExplorer');
  const blocks = usePhysicalBlocks();
  const { crops } = useScopedData();
  const parcels = useFilteredParcels();
  const clientFilter = useUi((state) => state.clientFilter);
  const visibleLayers = useUi((state) => state.visibleLayers);
  const selectedBlockId = useUi((state) => state.selectedBlockId);
  const selectBlock = useUi((state) => state.selectBlock);
  const selectParcel = useUi((state) => state.selectParcel);
  const [adapter, setAdapter] = useState<MapAdapter | null>(null);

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

  useEffect(
    () =>
      adapter?.onClick((click) => {
        if (!click) {
          selectBlock(null);
          selectParcel(null);
        } else if (click.layerId === 'physicalBlocks') {
          selectBlock(click.featureId);
          onBlockClick();
        } else if (click.layerId === 'parcels') {
          selectParcel(click.featureId);
        }
      }),
    [adapter, selectBlock, selectParcel, onBlockClick],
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
        {IS_DEMO_MAP && (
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
