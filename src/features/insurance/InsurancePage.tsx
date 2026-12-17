import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Page } from '@/components/ui/Page';
import { downloadParcels } from '@/lib/export';
import { formatHectares } from '@/lib/format';
import { matchesCoverageFilters, NO_COVERAGE_FILTERS } from '@/lib/parcelFigures';
import { PATHS } from '@/lib/paths';
import { useFilteredParcels, useParcelSummaries, useScopedData, useUi } from '@/store';
import { clientBars, cropBars } from './coverageDistribution';
import { CoverageMap } from './CoverageMap';
import { DistributionChart, type ChartBar } from './DistributionChart';
import { InsuranceFilters } from './InsuranceFilters';
import { formatPercent, insuranceFigures, insuranceRows } from './insuranceFigures';
import { InsuranceTable } from './InsuranceTable';

/** Coverage of the parcels under the client choice and the filters, with a table of their policies. */
export function InsurancePage() {
  const { t } = useTranslation(['insurance', 'common']);
  const scoped = useScopedData();
  const { policies } = scoped;
  const summaries = useParcelSummaries();
  const clientParcels = useFilteredParcels();
  const filters = useUi((state) => state.parcelFilters);
  const setFilters = useUi((state) => state.setParcelFilters);
  const setClientFilter = useUi((state) => state.setClientFilter);
  const setLayerVisible = useUi((state) => state.setLayerVisible);
  const selectParcel = useUi((state) => state.selectParcel);
  const navigate = useNavigate();

  // The figures, the map, the charts and the table come from the same rows (E05-REQ-04).
  const rows = useMemo(() => {
    const clientParcelIds = new Set(clientParcels.map(({ id }) => id));
    return insuranceRows(
      summaries.filter(
        (summary) => clientParcelIds.has(summary.id) && matchesCoverageFilters(summary, filters),
      ),
      policies,
    );
  }, [summaries, clientParcels, filters, policies]);
  const figures = useMemo(() => insuranceFigures(rows), [rows]);
  const byClient = useMemo(() => clientBars(rows, scoped), [rows, scoped]);
  const byCrop = useMemo(
    () => cropBars(rows, (crop) => t(`common:crop.${crop}`), t('overview.noCrop')),
    [rows, t],
  );

  const area = (areaHa: number) => t('overview.areaValue', { area: formatHectares(areaHa) });
  const figureItems = [
    { label: t('overview.totalArea'), value: area(figures.totalHa) },
    { label: t('overview.insuredArea'), value: area(figures.insuredHa) },
    { label: t('overview.uninsuredArea'), value: area(figures.uninsuredHa) },
    {
      label: t('overview.insuredShare'),
      value: t('overview.shareValue', { share: formatPercent(figures.insuredPercent) }),
    },
    { label: t('overview.insuredParcels'), value: String(figures.insuredParcels) },
    { label: t('overview.uninsuredParcels'), value: String(figures.uninsuredParcels) },
  ];

  const clearFilters = () => {
    setClientFilter(null);
    setFilters(NO_COVERAGE_FILTERS);
  };
  // Stable, so that the coverage map keeps its click handler.
  const openPolicy = useCallback(
    (parcelId: string) => {
      // A selected parcel is always on the map, as after a click on a row of the map's table.
      setLayerVisible('parcels', true);
      selectParcel(parcelId);
      void navigate(PATHS.parcel, { state: { tab: 'insurance' } });
    },
    [setLayerVisible, selectParcel, navigate],
  );
  // A client bar chooses the client as the tree does; a crop bar sets the crop filter only.
  const clientChart: ChartBar[] = byClient.map(({ value, name, insuredHa, uninsuredHa }) => ({
    key: `${value.kind}:${value.id}`,
    name,
    insuredHa,
    uninsuredHa,
    onChoose: () => {
      setClientFilter(value);
    },
  }));
  // The crop filter has no "no crop" value, so "Fără cultură" sets nothing.
  const cropChart: ChartBar[] = byCrop.map(({ value, name, insuredHa, uninsuredHa }) => ({
    key: value ?? '',
    name,
    insuredHa,
    uninsuredHa,
    onChoose:
      value === null
        ? null
        : () => {
            setFilters({ crop: value });
          },
  }));

  return (
    <Page title={t('title')}>
      <div className="flex h-full flex-col">
        <div className="border-b border-stone-200 p-4">
          <InsuranceFilters summaries={summaries} />
        </div>
        {rows.length === 0 ? (
          <EmptyState title={t('overview.noMatchTitle')} text={t('overview.noMatchText')}>
            <Button onClick={clearFilters}>{t('overview.clearFilters')}</Button>
          </EmptyState>
        ) : (
          <div className="flex flex-col gap-4 p-4">
            <dl className="flex flex-wrap gap-3">
              {figureItems.map(({ label, value }) => (
                <div key={label} className="min-w-40 rounded-lg border border-stone-200 px-4 py-2">
                  <dt className="text-sm text-stone-500">{label}</dt>
                  <dd className="text-lg font-semibold text-stone-800 tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <CoverageMap rows={rows} onOpen={openPolicy} />
            <div className="grid gap-6 xl:grid-cols-2">
              <DistributionChart title={t('overview.clientChart')} bars={clientChart} />
              <DistributionChart title={t('overview.cropChart')} bars={cropChart} />
            </div>
            <Button
              className="self-start"
              onClick={() => {
                downloadParcels(rows, scoped);
              }}
            >
              {t('common:export.action')}
            </Button>
            <InsuranceTable rows={rows} onOpen={openPolicy} />
          </div>
        )}
      </div>
    </Page>
  );
}
