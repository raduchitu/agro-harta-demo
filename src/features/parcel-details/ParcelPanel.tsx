import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/ui/EmptyState';
import { PanelSection } from '@/components/ui/PanelSection';
import { formatHectares, NO_VALUE } from '@/lib/format';
import { useParcelSummaries, useUi } from '@/store';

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
// TODO(2.1): show `tabs` for the selected parcel, in place of the summary.
export function ParcelPanel(_props: { tabs: ParcelTab[] }) {
  const { t } = useTranslation(['parcelDetails', 'common']);
  const selectedParcelId = useUi((state) => state.selectedParcelId);
  const parcel = useParcelSummaries().find(({ id }) => id === selectedParcelId);
  if (!parcel) return <EmptyState title={t('noSelectionTitle')} text={t('noSelectionText')} />;
  return (
    <PanelSection title={t('summaryTitle')}>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-stone-500">{t('number')}</dt>
        <dd className="font-medium">{parcel.number}</dd>
        <dt className="text-stone-500">{t('owner')}</dt>
        <dd>{parcel.owner}</dd>
        <dt className="text-stone-500">{t('roCode')}</dt>
        <dd>{parcel.roCode}</dd>
        <dt className="text-stone-500">{t('area')}</dt>
        <dd>{t('areaValue', { area: formatHectares(parcel.areaHa) })}</dd>
        <dt className="text-stone-500">{t('crop')}</dt>
        <dd>{parcel.crop ? t(`common:crop.${parcel.crop}`) : NO_VALUE}</dd>
        <dt className="text-stone-500">{t('coverage')}</dt>
        <dd>{t(`common:coverage.${parcel.status}`)}</dd>
      </dl>
    </PanelSection>
  );
}
