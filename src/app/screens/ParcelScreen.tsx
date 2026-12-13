import { useTranslation } from 'react-i18next';
import { Page } from '@/components/ui/Page';
import { ParcelPanel } from '@/features/parcel-details/ParcelPanel';
import { PARCEL_TABS } from '../parcelTabs';

export function ParcelScreen() {
  const { t } = useTranslation('parcelDetails');
  return (
    <Page title={t('title')}>
      <ParcelPanel tabs={PARCEL_TABS} />
    </Page>
  );
}
