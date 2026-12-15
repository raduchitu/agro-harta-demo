import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { PanelSection } from '@/components/ui/PanelSection';
import type { BaseMap, PolygonLayer } from '@/map';
import { useUi, type LayerId } from '@/store';

const BASE_MAPS: BaseMap[] = ['satellite', 'street', 'off'];

interface LayerControlsProps {
  /** Layers owned by other features. */
  extraLayers: PolygonLayer[];
  baseMap: BaseMap;
  onBaseMapChange: (baseMap: BaseMap) => void;
  /** During a boundary edit. The base map stays free, because it cannot end the edit. */
  layersLocked: boolean;
}

/** One toggle per layer, and the base map choice. */
export function LayerControls({
  extraLayers,
  baseMap,
  onBaseMapChange,
  layersLocked,
}: LayerControlsProps) {
  const { t } = useTranslation('mapExplorer');
  const visibleLayers = useUi((state) => state.visibleLayers);
  const setLayerVisible = useUi((state) => state.setLayerVisible);
  const baseMapGroup = useId();
  // Story 2.5 must supply the insurance layer even while it is off (`visible: false`): without it
  // there is no toggle to turn it on. Comparison layers get no toggle.
  const toggles: LayerId[] = extraLayers.some(({ id }) => id === 'insurance')
    ? ['physicalBlocks', 'parcels', 'insurance']
    : ['physicalBlocks', 'parcels'];

  return (
    <>
      <PanelSection title={t('layersTitle')}>
        <div role="group" aria-label={t('layersTitle')} className="text-sm">
          {toggles.map((layer) => (
            <label key={layer} className="flex items-center gap-2 py-1 has-disabled:opacity-50">
              <input
                type="checkbox"
                className="accent-green-700"
                disabled={layersLocked}
                checked={visibleLayers[layer]}
                onChange={(event) => {
                  setLayerVisible(layer, event.target.checked);
                }}
              />
              {t(`layers.${layer}`)}
            </label>
          ))}
        </div>
      </PanelSection>
      <PanelSection title={t('baseMapTitle')}>
        <div role="radiogroup" aria-label={t('baseMapTitle')} className="text-sm">
          {BASE_MAPS.map((option) => (
            <label key={option} className="flex items-center gap-2 py-1">
              <input
                type="radio"
                name={baseMapGroup}
                className="accent-green-700"
                checked={baseMap === option}
                onChange={() => {
                  onBaseMapChange(option);
                }}
              />
              {t(`baseMaps.${option}`)}
            </label>
          ))}
        </div>
      </PanelSection>
    </>
  );
}
