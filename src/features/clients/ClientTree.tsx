import { useTranslation } from 'react-i18next';
import { PanelSection } from '@/components/ui/PanelSection';

// TODO(1.2): expandable tree from useScopedData; a click calls setClientFilter.
export function ClientTree() {
  const { t } = useTranslation('clients');
  return (
    <PanelSection title={t('treeTitle')}>
      <p className="text-sm text-stone-500">{t('treeEmpty')}</p>
    </PanelSection>
  );
}
