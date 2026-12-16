import { useTranslation } from 'react-i18next';
import { PanelSection } from '@/components/ui/PanelSection';
import { areaHa } from '@/gis/area';
import { formatHectares, NO_VALUE } from '@/lib/format';
import { useScopedData } from '@/store';
import { useComparison } from './useComparison';

/** With a sign, except for a difference that rounds to zero: `+1,50`, `-1,50`, `0,00`. */
const SIGNED_HECTARES = new Intl.NumberFormat('ro-RO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
});

/** The area of the imported and of the edited boundary. During an edit it follows the draft. */
export function GeometryTab({ parcelId }: { parcelId: string }) {
  const { t } = useTranslation('boundaryEditing');
  const parcel = useScopedData().parcels.find(({ id }) => id === parcelId);
  const comparison = useComparison(parcelId);
  if (!parcel) return null;
  const diff = comparison?.diff;
  return (
    <PanelSection title={t('figures.title')}>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-stone-500">{t('figures.original')}</dt>
        <dd>{t('figures.area', { area: formatHectares(areaHa(parcel.geometryOriginal)) })}</dd>
        {comparison && (
          <>
            <dt className="text-stone-500">{t('figures.modified')}</dt>
            <dd>
              {diff ? t('figures.area', { area: formatHectares(diff.modifiedHa) }) : NO_VALUE}
            </dd>
            <dt className="text-stone-500">{t('figures.difference')}</dt>
            <dd className="font-medium">
              {diff
                ? t('figures.area', { area: SIGNED_HECTARES.format(diff.differenceHa) })
                : NO_VALUE}
            </dd>
          </>
        )}
      </dl>
      {!comparison && <p className="mt-2 text-sm text-stone-600">{t('figures.notEdited')}</p>}
    </PanelSection>
  );
}
