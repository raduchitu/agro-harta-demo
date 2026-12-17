import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { SelectField } from '@/components/ui/SelectField';
import { useScopedData, useUi, type ParcelSummary } from '@/store';
import {
  chosenClient,
  compareText,
  filterOptions,
  listedCompanies,
  shownClients,
  type ClientListKind,
} from './insuranceFigures';

const INSURANCE_VALUES = ['insured', 'uninsured'] as const;

/** The "all" option of each client list. */
const ALL_CLIENTS = {
  holding: 'allHoldings',
  company: 'allCompanies',
  farmer: 'allFarmers',
} as const;

interface FilterProps<T extends string> {
  label: string;
  allLabel: string;
  value: T | null;
  options: readonly { value: T; label: string }[];
  onChange: (value: T | null) => void;
}

function Filter<T extends string>({ label, allLabel, value, options, onChange }: FilterProps<T>) {
  return (
    <div className="w-52">
      <SelectField
        label={label}
        emptyLabel={allLabel}
        value={value ?? ''}
        options={options}
        onValueChange={(chosen) => {
          onChange(chosen === '' ? null : chosen);
        }}
      />
    </div>
  );
}

/**
 * The seven filters of the insurance screen. The client lists set the client choice of the tree;
 * a list without a client in the scope is hidden. The lists of values hold those of the scoped
 * parcels and the active filter.
 */
export function InsuranceFilters({ summaries }: { summaries: ParcelSummary[] }) {
  const { t } = useTranslation(['insurance', 'common']);
  const scoped = useScopedData();
  const clientFilter = useUi((state) => state.clientFilter);
  const setClientFilter = useUi((state) => state.setClientFilter);
  const filters = useUi((state) => state.parcelFilters);
  const setFilters = useUi((state) => state.setParcelFilters);

  const shown = shownClients(clientFilter, scoped);
  const options = useMemo(() => filterOptions(summaries, filters), [summaries, filters]);
  const choose = (kind: ClientListKind) => (id: string | null) => {
    setClientFilter(chosenClient(kind, id, shown));
  };
  const clientLists = [
    { kind: 'holding' as const, inScope: scoped.holdings, clients: scoped.holdings },
    {
      kind: 'company' as const,
      inScope: scoped.companies,
      clients: listedCompanies(scoped.companies, shown.holdingId),
    },
    { kind: 'farmer' as const, inScope: scoped.farmers, clients: scoped.farmers },
  ];

  return (
    <section aria-label={t('overview.filters')} className="flex flex-wrap gap-3">
      {clientLists.map(
        ({ kind, inScope, clients }) =>
          inScope.length > 0 && (
            <Filter
              key={kind}
              label={t(`overview.${kind}`)}
              allLabel={t(`overview.${ALL_CLIENTS[kind]}`)}
              value={shown[`${kind}Id`]}
              options={clients.map(({ id, name }) => ({ value: id, label: name }))}
              onChange={choose(kind)}
            />
          ),
      )}
      <Filter
        label={t('overview.county')}
        allLabel={t('overview.allCounties')}
        value={filters.county}
        options={options.counties.map((county) => ({ value: county, label: county }))}
        onChange={(county) => {
          setFilters({ county });
        }}
      />
      <Filter
        label={t('overview.crop')}
        allLabel={t('overview.allCrops')}
        value={filters.crop}
        options={options.crops
          .map((crop) => ({ value: crop, label: t(`common:crop.${crop}`) }))
          .sort((a, b) => compareText(a.label, b.label))}
        onChange={(crop) => {
          setFilters({ crop });
        }}
      />
      <Filter
        label={t('overview.insurance')}
        allLabel={t('overview.allParcels')}
        value={filters.insurance}
        options={INSURANCE_VALUES.map((insurance) => ({
          value: insurance,
          label: t(`overview.${insurance}`),
        }))}
        onChange={(insurance) => {
          setFilters({ insurance });
        }}
      />
      <Filter
        label={t('overview.provider')}
        allLabel={t('overview.allProviders')}
        value={filters.provider}
        options={options.providers.map((provider) => ({ value: provider, label: provider }))}
        onChange={(provider) => {
          setFilters({ provider });
        }}
      />
    </section>
  );
}
