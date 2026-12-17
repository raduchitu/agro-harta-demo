import { useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { CoverageStatus } from '@/domain/types';
import { useUi } from '@/store';
import { compareText, listedCrops, listedProviders, type ParcelRow } from './parcelRows';

const STATUSES: CoverageStatus[] = ['insured', 'uninsured', 'attention'];

const CONTROL_STYLE =
  'rounded border border-stone-300 bg-white px-2 py-1 focus-visible:outline-2 focus-visible:outline-green-700';

interface FilterSelectProps<T extends string> {
  label: string;
  allLabel: string;
  value: T | null;
  options: { value: T; name: string }[];
  onChange: (value: T | null) => void;
}

function FilterSelect<T extends string>({
  label,
  allLabel,
  value,
  options,
  onChange,
}: FilterSelectProps<T>) {
  return (
    <select
      aria-label={label}
      className={CONTROL_STYLE}
      value={value ?? ''}
      onChange={(event) => {
        onChange(options.find((option) => option.value === event.target.value)?.value ?? null);
      }}
    >
      <option value="">{allLabel}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.name}
        </option>
      ))}
    </select>
  );
}

/**
 * Search and filters of the parcel table. The lists hold the values of `rows`, and the active crop
 * and provider. `children` go at the end of the bar.
 */
export function ParcelFilterBar({ rows, children }: { rows: ParcelRow[]; children?: ReactNode }) {
  const { t } = useTranslation(['mapExplorer', 'common']);
  const filters = useUi((state) => state.parcelFilters);
  const setFilters = useUi((state) => state.setParcelFilters);

  const counties = useMemo(
    () =>
      [...new Set(rows.map(({ county }) => county))]
        .sort(compareText)
        .map((county) => ({ value: county, name: county })),
    [rows],
  );
  const crops = useMemo(
    () =>
      listedCrops(rows, filters.crop)
        .map((crop) => ({ value: crop, name: t(`common:crop.${crop}`) }))
        .sort((a, b) => compareText(a.name, b.name)),
    [rows, filters.crop, t],
  );
  const providers = useMemo(
    () =>
      listedProviders(rows, filters.provider)
        .sort(compareText)
        .map((provider) => ({ value: provider, name: provider })),
    [rows, filters.provider],
  );

  return (
    <div className="flex gap-2 border-b border-stone-200 p-1.5 text-xs">
      <input
        type="search"
        aria-label={t('tableSearch')}
        placeholder={t('tableSearchHint')}
        className={`min-w-0 flex-1 ${CONTROL_STYLE}`}
        value={filters.search}
        onChange={(event) => {
          setFilters({ search: event.target.value });
        }}
      />
      <FilterSelect
        label={t('columns.county')}
        allLabel={t('allCounties')}
        value={filters.county}
        options={counties}
        onChange={(county) => {
          setFilters({ county });
        }}
      />
      <FilterSelect
        label={t('columns.cropName')}
        allLabel={t('allCrops')}
        value={filters.crop}
        options={crops}
        onChange={(crop) => {
          setFilters({ crop });
        }}
      />
      <FilterSelect
        label={t('provider')}
        allLabel={t('allProviders')}
        value={filters.provider}
        options={providers}
        onChange={(provider) => {
          setFilters({ provider });
        }}
      />
      <FilterSelect
        label={t('columns.statusName')}
        allLabel={t('allStatuses')}
        value={filters.status}
        options={STATUSES.map((status) => ({
          value: status,
          name: t(`common:coverage.${status}`),
        }))}
        onChange={(status) => {
          setFilters({ status });
        }}
      />
      {children}
    </div>
  );
}
