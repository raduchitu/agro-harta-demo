import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/ui/EmptyState';
import { Page } from '@/components/ui/Page';
import { formatHectares } from '@/lib/format';
import {
  useFilteredParcels,
  useParcelSummaries,
  useScopedData,
  useUi,
  type ClientFilter,
  type ScopedData,
} from '@/store';
import { coverageFigures } from './coverageFigures';

/** The name of the client, or the code of the RO identifier, that the filter selects. */
function clientName(
  { kind, id }: ClientFilter,
  { holdings, companies, farmers, roIdentifiers }: ScopedData,
): string | undefined {
  switch (kind) {
    case 'holding':
      return holdings.find((holding) => holding.id === id)?.name;
    case 'company':
      return companies.find((company) => company.id === id)?.name;
    case 'farmer':
      return farmers.find((farmer) => farmer.id === id)?.name;
    case 'roIdentifier':
      return roIdentifiers.find((ro) => ro.id === id)?.code;
  }
}

function AreaFigure({ label, areaHa }: { label: string; areaHa: number }) {
  const { t } = useTranslation('dashboard');
  return (
    <div className="min-w-56 rounded-lg border border-stone-200 px-4 py-3">
      <dt className="text-sm text-stone-500">{label}</dt>
      <dd className="text-2xl font-semibold text-stone-800">
        {t('areaValue', { area: formatHectares(areaHa) })}
      </dd>
    </div>
  );
}

// TODO(5.1): the other figures.
export function DashboardPage() {
  const { t } = useTranslation(['dashboard', 'common']);
  const scoped = useScopedData();
  const summaries = useParcelSummaries();
  const clientParcels = useFilteredParcels();
  const clientFilter = useUi((state) => state.clientFilter);
  const setClientFilter = useUi((state) => state.setClientFilter);

  const { insuredHa, uninsuredHa } = useMemo(() => {
    const clientParcelIds = new Set(clientParcels.map(({ id }) => id));
    return coverageFigures(summaries.filter(({ id }) => clientParcelIds.has(id)));
  }, [summaries, clientParcels]);

  return (
    <Page title={t('title')}>
      <div className="flex h-full flex-col">
        <div className="flex flex-col gap-3 border-b border-stone-200 p-4">
          {clientFilter && (
            <div className="flex items-center gap-3 text-sm">
              <p>{t('selectedClient', { name: clientName(clientFilter, scoped) ?? '' })}</p>
              <button
                type="button"
                className="rounded px-1 py-1 text-xs font-medium text-green-800 hover:bg-green-100"
                onClick={() => {
                  setClientFilter(null);
                }}
              >
                {t('clearFilter')}
              </button>
            </div>
          )}
          <dl className="flex flex-wrap gap-4">
            <AreaFigure label={t('insuredArea')} areaHa={insuredHa} />
            <AreaFigure label={t('uninsuredArea')} areaHa={uninsuredHa} />
          </dl>
        </div>
        <div className="min-h-0 flex-1">
          <EmptyState
            title={t('emptyTitle')}
            text={t('emptyText')}
            badge={t('common:plannedForPhase', { phase: 5 })}
          />
        </div>
      </div>
    </Page>
  );
}
