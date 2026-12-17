import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { Page } from '@/components/ui/Page';
import { ParcelPanel, type ParcelTabId } from '@/features/parcel-details/ParcelPanel';
import { PARCEL_TABS } from '../parcelTabs';

/**
 * The tab that the navigation asks for, such as `{ tab: 'insurance' }` from the insurance table.
 * Only one known tab id counts; anything else opens "General".
 */
function requestedTab(state: unknown): ParcelTabId | undefined {
  if (typeof state !== 'object' || state === null || !('tab' in state)) return undefined;
  return PARCEL_TABS.find(({ id }) => id === state.tab)?.id;
}

export function ParcelScreen() {
  const { t } = useTranslation('parcelDetails');
  const { state } = useLocation();
  return (
    <Page title={t('title')}>
      <ParcelPanel tabs={PARCEL_TABS} initialTab={requestedTab(state)} />
    </Page>
  );
}
