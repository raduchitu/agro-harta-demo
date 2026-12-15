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
}

/** Parcel details, used by the map side panel and by the details screen. */
export function ParcelPanel({ tabs }: ParcelPanelProps) {
  const { t } = useTranslation('parcelDetails');
  const selectedParcelId = useUi((state) => state.selectedParcelId);
  const parcel = useScopedData().parcels.find(({ id }) => id === selectedParcelId);
  if (!parcel) return <EmptyState title={t('noSelectionTitle')} text={t('noSelectionText')} />;
  // The key opens "General" for another parcel, and discards the forms of the old one.
  return <ParcelTabs key={parcel.id} parcelId={parcel.id} tabs={tabs} />;
}

function ParcelTabs({ parcelId, tabs }: ParcelTabProps & ParcelPanelProps) {
  const { t } = useTranslation('parcelDetails');
  const [selected, setSelected] = useState<ParcelTabId>('general');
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
