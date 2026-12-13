import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/ui/EmptyState';
import { Page } from '@/components/ui/Page';

// TODO(4.1, 4.2)
export function ClientsPage() {
  const { t } = useTranslation(['clients', 'common']);
  return (
    <Page title={t('title')}>
      <EmptyState
        title={t('emptyTitle')}
        text={t('emptyText')}
        badge={t('common:plannedForPhase', { phase: 4 })}
      />
    </Page>
  );
}
