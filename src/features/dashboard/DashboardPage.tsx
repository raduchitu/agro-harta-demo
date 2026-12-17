import { useId, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Page } from '@/components/ui/Page';
import { formatDateTime, formatHectares, NO_VALUE } from '@/lib/format';
import { coverageFigures, matchesCoverageFilters, NO_COVERAGE_FILTERS } from '@/lib/parcelFigures';
import { PATHS } from '@/lib/paths';
import { parcelStyle } from '@/map/layers/cropStyle';
import { coverageStyle } from '@/map/layers/insurance';
import {
  useCurrentUser,
  useFilteredParcels,
  useParcelSummaries,
  usePermission,
  useScopedData,
  useUi,
  type ClientFilter,
  type ParcelFilters,
  type ScopedData,
} from '@/store';
import {
  clientCounts,
  cropGroups,
  recentImports,
  statusGroups,
  type RecentImport,
} from './dashboardTotals';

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

interface ChartGroup {
  label: string;
  areaHa: number;
  colour: string;
}

/**
 * Bars in HTML, so that each label and its hectares are text beside each other. A thin border keeps
 * a near-white colour, such as wheat, visible on white.
 */
function BarChart({ title, groups }: { title: string; groups: ChartGroup[] }) {
  const { t } = useTranslation('dashboard');
  const titleId = useId();
  const totalHa = groups.reduce((sum, { areaHa }) => sum + areaHa, 0);
  return (
    <section className="space-y-2">
      <h2 id={titleId} className="text-sm font-semibold text-stone-800">
        {title}
      </h2>
      <ul aria-labelledby={titleId} className="space-y-1.5 text-sm">
        {groups.map(({ label, areaHa, colour }) => (
          <li key={label} className="grid grid-cols-[10rem_1fr_7rem] items-center gap-3">
            <span className="text-stone-700">{label}</span>
            <span aria-hidden="true" className="h-3 rounded bg-stone-100">
              {/* No bar for an empty group: its border alone would look like hectares. */}
              {areaHa > 0 && (
                <span
                  className="block h-full rounded border border-stone-300"
                  style={{ width: `${String((areaHa / totalHa) * 100)}%`, backgroundColor: colour }}
                />
              )}
            </span>
            <span className="text-right text-stone-800 tabular-nums">
              {t('areaValue', { area: formatHectares(areaHa) })}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Totals({ items }: { items: { label: string; value: string }[] }) {
  const { t } = useTranslation('dashboard');
  return (
    <ul aria-label={t('totals.title')} className="flex flex-wrap gap-3">
      {items.map(({ label, value }) => (
        <li key={label} className="min-w-32 rounded-lg border border-stone-200 px-4 py-2">
          <span className="block text-sm text-stone-500">{label}</span>
          <span className="block text-lg font-semibold text-stone-800 tabular-nums">{value}</span>
        </li>
      ))}
    </ul>
  );
}

/** The county, crop, insurance and provider filters that are set, with a button that clears them. */
function ActiveFilters({ filters }: { filters: ParcelFilters }) {
  const { t } = useTranslation(['dashboard', 'common']);
  const setClientFilter = useUi((state) => state.setClientFilter);
  const setFilters = useUi((state) => state.setParcelFilters);
  const { county, crop, insurance, provider } = filters;
  const items = [
    county && t('filters.county', { value: county }),
    crop && t('filters.crop', { value: t(`common:crop.${crop}`) }),
    insurance && t('filters.insurance', { value: t(`filters.${insurance}`) }),
    provider && t('filters.provider', { value: provider }),
  ].filter((item) => item !== null);
  if (items.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <ul aria-label={t('filters.title')} className="flex flex-wrap gap-2">
        {items.map((item) => (
          <li key={item} className="rounded bg-stone-100 px-2 py-0.5">
            {item}
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="rounded px-1 py-1 text-xs font-medium text-green-800 hover:bg-green-100"
        onClick={() => {
          // Everything that the dashboard follows, as on the insurance screen (E05-REQ-06, 16).
          setClientFilter(null);
          setFilters(NO_COVERAGE_FILTERS);
        }}
      >
        {t('filters.clear')}
      </button>
    </div>
  );
}

function RecentImports({ imports }: { imports: RecentImport[] }) {
  const { t } = useTranslation('dashboard');
  const titleId = useId();
  return (
    <section className="space-y-2">
      <h2 id={titleId} className="text-sm font-semibold text-stone-800">
        {t('recentImports')}
      </h2>
      {imports.length === 0 ? (
        <p className="text-sm text-stone-600">{t('noImports')}</p>
      ) : (
        // The import screen holds the history; there is no page per import (story 4.5).
        <ul aria-labelledby={titleId} className="space-y-1 text-sm">
          {imports.map(({ id, fileName, client, importedAt }) => (
            <li key={id}>
              <Link
                to={PATHS.import}
                className="block rounded px-2 py-1 break-words hover:bg-green-50"
              >
                <span className="block font-medium text-green-800">{fileName}</span>
                <span className="block text-xs text-stone-600">
                  {t('importDetails', {
                    client: client ?? NO_VALUE,
                    date: formatDateTime(importedAt),
                  })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function DashboardPage() {
  const { t } = useTranslation(['dashboard', 'common']);
  const scoped = useScopedData();
  const summaries = useParcelSummaries();
  const clientParcels = useFilteredParcels();
  const clientFilter = useUi((state) => state.clientFilter);
  const parcelFilters = useUi((state) => state.parcelFilters);
  const setClientFilter = useUi((state) => state.setClientFilter);
  const isFarmer = useCurrentUser().role === 'farmer';
  const canImport = usePermission('shp.import');

  // The client counts and the imports follow the client choice alone (E05-REQ-16).
  const filteredSummaries = useMemo(() => {
    const clientParcelIds = new Set(clientParcels.map(({ id }) => id));
    return summaries.filter(
      (summary) =>
        clientParcelIds.has(summary.id) && matchesCoverageFilters(summary, parcelFilters),
    );
  }, [summaries, clientParcels, parcelFilters]);
  const { insuredHa, uninsuredHa } = useMemo(
    () => coverageFigures(filteredSummaries),
    [filteredSummaries],
  );
  const counts = useMemo(() => clientCounts(scoped, clientFilter), [scoped, clientFilter]);
  const imports = useMemo(() => recentImports(scoped, clientFilter), [scoped, clientFilter]);
  const totalHa = filteredSummaries.reduce((sum, { areaHa }) => sum + areaHa, 0);

  const totals = [
    // Always 0 for a farmer, so a farmer does not see them.
    ...(isFarmer
      ? []
      : [
          { label: t('totals.holdings'), value: String(counts.holdings) },
          { label: t('totals.companies'), value: String(counts.companies) },
        ]),
    { label: t('totals.farmers'), value: String(counts.farmers) },
    { label: t('totals.parcels'), value: String(filteredSummaries.length) },
    { label: t('totals.area'), value: t('areaValue', { area: formatHectares(totalHa) }) },
  ];
  const cropChart = cropGroups(filteredSummaries).map(({ crop, areaHa }) => ({
    label: crop ? t(`common:crop.${crop}`) : t('noCrop'),
    areaHa,
    colour: parcelStyle(crop ?? undefined).fill,
  }));
  const statusChart = statusGroups(filteredSummaries).map(({ status, areaHa }) => ({
    label: t(`common:coverage.${status}`),
    areaHa,
    colour: coverageStyle(status).fill,
  }));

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
          <ActiveFilters filters={parcelFilters} />
          <dl className="flex flex-wrap gap-4">
            <AreaFigure label={t('insuredArea')} areaHa={insuredHa} />
            <AreaFigure label={t('uninsuredArea')} areaHa={uninsuredHa} />
          </dl>
        </div>
        <div className="flex flex-col gap-6 p-4">
          <Totals items={totals} />
          {filteredSummaries.length === 0 ? (
            <p className="text-sm text-stone-600">{t('noParcels')}</p>
          ) : (
            <div className="grid gap-6 xl:grid-cols-2">
              <BarChart title={t('cropChart')} groups={cropChart} />
              <BarChart title={t('statusChart')} groups={statusChart} />
            </div>
          )}
          {canImport && <RecentImports imports={imports} />}
          <div className="flex gap-4 text-sm font-medium">
            <Link to={PATHS.map} className="text-green-800 hover:underline">
              {t('openMap')}
            </Link>
            <Link to={PATHS.clients} className="text-green-800 hover:underline">
              {t('openClients')}
            </Link>
          </div>
        </div>
      </div>
    </Page>
  );
}
