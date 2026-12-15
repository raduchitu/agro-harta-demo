import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { PanelSection } from '@/components/ui/PanelSection';
import type { AttributeValue } from '@/domain/types';
import { formatHectares, NO_VALUE } from '@/lib/format';
import { useParcelSummaries, useScopedData } from '@/store';
import type { ParcelTabProps } from './ParcelPanel';

/**
 * An imported number in the Romanian style, without a thousands point, so that a year stays `2026`.
 * 20 decimals, because the default of 3 would round the imported value.
 */
const IMPORTED_NUMBER = new Intl.NumberFormat('ro-RO', {
  useGrouping: false,
  maximumFractionDigits: 20,
});

/** The summary of the parcel, then the attributes as they came from the imported file. */
export function GeneralTab({ parcelId }: ParcelTabProps) {
  return (
    <>
      <ParcelSummarySection parcelId={parcelId} />
      <ImportedAttributesSection parcelId={parcelId} />
    </>
  );
}

function ParcelSummarySection({ parcelId }: ParcelTabProps) {
  const { t } = useTranslation(['parcelDetails', 'common']);
  const parcel = useParcelSummaries().find(({ id }) => id === parcelId);
  if (!parcel) return null;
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

function ImportedAttributesSection({ parcelId }: ParcelTabProps) {
  const { t } = useTranslation('parcelDetails');
  const parcel = useScopedData().parcels.find(({ id }) => id === parcelId);
  const attributes = Object.entries(parcel?.originalAttributes ?? {});
  if (attributes.length === 0) return null;

  const format = (value: AttributeValue): string => {
    if (value === null || value === '') return NO_VALUE;
    if (typeof value === 'boolean') return value ? t('yes') : t('no');
    return typeof value === 'number' ? IMPORTED_NUMBER.format(value) : value;
  };
  return (
    <PanelSection title={t('attributesTitle')}>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {attributes.map(([name, value]) => (
          <Fragment key={name}>
            <dt className="text-stone-500">{name}</dt>
            <dd>{format(value)}</dd>
          </Fragment>
        ))}
      </dl>
    </PanelSection>
  );
}
