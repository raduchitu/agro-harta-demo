import { useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/ui/EmptyState';
import { Tabs } from '@/components/ui/Tabs';
import { useScopedData, useUi } from '@/store';

export interface ParcelTabProps {
  parcelId: string;
}

export type ParcelTabId =
  'general' | 'crops' | 'treatments' | 'observations' | 'geometry' | 'insurance';

export interface ParcelTab {
  id: ParcelTabId;
  Content: ComponentType<ParcelTabProps>;
}

interface ParcelPanelProps {
  tabs: ParcelTab[];
  /** The tab that opens first. "General" if it is not given. */
  initialTab?: ParcelTabId;
}

/** Parcel details, used by the map side panel and by the details screen. */
export function ParcelPanel({ tabs, initialTab }: ParcelPanelProps) {
  const { t } = useTranslation('parcelDetails');
  const selectedParcelId = useUi((state) => state.selectedParcelId);
  const parcel = useScopedData().parcels.find(({ id }) => id === selectedParcelId);
  if (!parcel) return <EmptyState title={t('noSelectionTitle')} text={t('noSelectionText')} />;
  // The key opens the first tab again for another parcel, and discards the forms of the old one.
  return <ParcelTabs key={parcel.id} parcelId={parcel.id} tabs={tabs} initialTab={initialTab} />;
}

function ParcelTabs({ parcelId, tabs, initialTab = 'general' }: ParcelTabProps & ParcelPanelProps) {
  const { t } = useTranslation('parcelDetails');
  const [selected, setSelected] = useState<ParcelTabId>(initialTab);
  return (
    <Tabs
      label={t('title')}
      tabs={tabs.map(({ id, Content }) => ({
        id,
        label: t(`tabs.${id}`),
        content: <Content parcelId={parcelId} />,
      }))}
      selected={selected}
      onSelect={setSelected}
    />
  );
}
