import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/ui/EmptyState';
import { Page } from '@/components/ui/Page';

// TODO(1.6): insured and uninsured area. TODO(5.1): the other figures.
export function DashboardPage() {
  const { t } = useTranslation(['dashboard', 'common']);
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
