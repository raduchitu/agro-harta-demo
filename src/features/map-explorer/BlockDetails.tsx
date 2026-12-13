import { useTranslation } from 'react-i18next';
import { PanelSection } from '@/components/ui/PanelSection';
import { usePhysicalBlocks } from '@/store';

/** The selected physical block, in the right panel. */
export function BlockDetails({ blockId }: { blockId: string }) {
  const { t } = useTranslation('mapExplorer');
  const block = usePhysicalBlocks().find(({ id }) => id === blockId);
  if (!block) return null;
  return (
    <PanelSection title={t('blockTitle')}>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-stone-500">{t('blockId')}</dt>
        <dd className="font-medium">{block.id}</dd>
        <dt className="text-stone-500">{t('blockLocality')}</dt>
        <dd>{block.locality}</dd>
        <dt className="text-stone-500">{t('blockCounty')}</dt>
        <dd>{block.county}</dd>
      </dl>
    </PanelSection>
  );
}
