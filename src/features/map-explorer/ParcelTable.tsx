import { useTranslation } from 'react-i18next';

// TODO(1.5): TanStack Table over useScopedData, with current crop and coverage status columns.
export function ParcelTable() {
  const { t } = useTranslation('mapExplorer');
  return <p className="p-3 text-sm text-stone-500">{t('tableEmpty')}</p>;
}
