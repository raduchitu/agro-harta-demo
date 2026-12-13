import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/ui/EmptyState';

export interface ParcelTabProps {
  parcelId: string;
}

export type ParcelTabId =
  'general' | 'crops' | 'treatments' | 'observations' | 'geometry' | 'insurance';

export interface ParcelTab {
  id: ParcelTabId;
  Content: ComponentType<ParcelTabProps>;
}

/** Parcel details, used by the map side panel and by the details screen. */
// TODO(1.5): summary of the selected parcel. TODO(2.1): show `tabs` for the selected parcel.
export function ParcelPanel(_props: { tabs: ParcelTab[] }) {
  const { t } = useTranslation('parcelDetails');
  return <EmptyState title={t('noSelectionTitle')} text={t('noSelectionText')} />;
}
