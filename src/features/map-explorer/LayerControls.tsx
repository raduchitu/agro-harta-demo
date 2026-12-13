import { useTranslation } from 'react-i18next';
import { PanelSection } from '@/components/ui/PanelSection';

// TODO(1.3): one toggle per layer, base map choice and legend.
export function LayerControls() {
  const { t } = useTranslation('mapExplorer');
  return (
    <PanelSection title={t('layersTitle')}>
      <p className="text-sm text-stone-500">{t('layersEmpty')}</p>
    </PanelSection>
  );
}
