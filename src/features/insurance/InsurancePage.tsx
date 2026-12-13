import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/ui/EmptyState';
import { Page } from '@/components/ui/Page';

// TODO(5.2)
export function InsurancePage() {
  const { t } = useTranslation(['insurance', 'common']);
  return (
    <Page title={t('title')}>
      <EmptyState
        title={t('emptyTitle')}
        text={t('emptyText')}
        badge={t('common:plannedForPhase', { phase: 5 })}
      />
    </Page>
  );
}
