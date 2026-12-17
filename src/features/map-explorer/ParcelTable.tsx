import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react';
import {
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { downloadParcels } from '@/lib/export';
import { formatHectares, NO_VALUE } from '@/lib/format';
import { useFilteredParcels, useParcelSummaries, useScopedData, useUi } from '@/store';
import { ParcelFilterBar } from './ParcelFilterBar';
import {
  compareRows,
  filterRows,
  NO_TABLE_FILTERS,
  type ParcelColumn,
  type ParcelRow,
} from './parcelRows';

const COLUMN_IDS: ParcelColumn[] = [
  'number',
  'owner',
  'roCode',
  'county',
  'locality',
  'areaHa',
  'cropName',
  'statusName',
];

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
});
const helper = createColumnHelper<typeof features, ParcelRow>();
const columns = helper.columns(
  COLUMN_IDS.map((id) =>
    helper.accessor(id, { sortFn: (a, b) => compareRows(a.original, b.original, id) }),
  ),
);

const ARIA_SORT = { asc: 'ascending', desc: 'descending' } as const;
const SORT_ARROW = { asc: '▲', desc: '▼' };

export interface ParcelTableHandle {
  /** Scrolls to the row of the selected parcel. Clears the search and filters if they hide it. */
  reveal(parcelId: string): void;
}

interface ParcelTableProps {
  /** Whether the panel around the table is open. */
  open: boolean;
  /** Called for each click on a row, also when its parcel is already selected. */
  onRowClick: (parcelId: string) => void;
  ref: Ref<ParcelTableHandle>;
}

/** The parcels under the selected client, the same as on the map, with search, filters and sort. */
export function ParcelTable({ open, onRowClick, ref }: ParcelTableProps) {
  const { t } = useTranslation(['mapExplorer', 'common']);
  const scoped = useScopedData();
  const summaries = useParcelSummaries();
  const clientParcels = useFilteredParcels();
  const filters = useUi((state) => state.parcelFilters);
  const setFilters = useUi((state) => state.setParcelFilters);
  const selectedParcelId = useUi((state) => state.selectedParcelId);
  const selectedRow = useRef<HTMLTableRowElement>(null);
  // A new object for each call, so that the same parcel is revealed again.
  const [revealed, setRevealed] = useState<{ parcelId: string } | null>(null);

  const scopedRows = useMemo(
    () =>
      summaries.map((summary) => ({
        ...summary,
        cropName: summary.crop ? t(`common:crop.${summary.crop}`) : NO_VALUE,
        statusName: t(`common:coverage.${summary.status}`),
      })),
    [summaries, t],
  );
  const rows = useMemo(() => {
    const clientParcelIds = new Set(clientParcels.map(({ id }) => id));
    return filterRows(
      scopedRows.filter(({ id }) => clientParcelIds.has(id)),
      filters,
    );
  }, [scopedRows, clientParcels, filters]);

  const table = useTable({
    features,
    columns,
    data: rows,
    getRowId: ({ id }) => id,
    initialState: { sorting: [{ id: 'number', desc: false }] },
    enableSortingRemoval: false,
    enableMultiSort: false,
    sortDescFirst: false,
  });

  useImperativeHandle(
    ref,
    () => ({
      reveal: (parcelId) => {
        if (!rows.some(({ id }) => id === parcelId)) setFilters(NO_TABLE_FILTERS);
        setRevealed({ parcelId });
      },
    }),
    [rows, setFilters],
  );

  // Not after a sort or a filter: those must leave the scroll position alone.
  useEffect(() => {
    if (open) selectedRow.current?.scrollIntoView({ block: 'nearest' });
  }, [open, revealed]);

  return (
    <div className="flex h-full flex-col">
      <ParcelFilterBar rows={scopedRows}>
        {/* The rows as the table shows them: filtered and in its sort order (E05-REQ-07). */}
        <Button
          className="whitespace-nowrap"
          disabled={rows.length === 0}
          onClick={() => {
            downloadParcels(
              table.getRowModel().rows.map(({ original }) => original),
              scoped,
            );
          }}
        >
          {t('common:export.action')}
        </Button>
      </ParcelFilterBar>
      {/* The scroll padding keeps a revealed row out from under the sticky header. */}
      <div className="min-h-0 flex-1 scroll-pt-7 overflow-auto">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-stone-100 text-stone-600">
            <tr className="h-7">
              {table.getFlatHeaders().map(({ id, column }) => {
                const sorted = column.getIsSorted();
                return (
                  <th
                    key={id}
                    aria-sort={sorted ? ARIA_SORT[sorted] : undefined}
                    className="px-1 font-medium whitespace-nowrap"
                  >
                    <button
                      type="button"
                      className="rounded hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-green-700"
                      onClick={column.getToggleSortingHandler()}
                    >
                      {t(`columns.${column.id as ParcelColumn}`)}
                      <span aria-hidden className="ml-1 inline-block w-2 text-[0.5rem]">
                        {sorted && SORT_ARROW[sorted]}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {table.getRowModel().rows.map(({ id, original }) => {
              const selected = id === selectedParcelId;
              return (
                <tr
                  key={id}
                  ref={selected ? selectedRow : undefined}
                  aria-current={selected}
                  className={`h-7 cursor-pointer border-b border-stone-100 ${
                    selected ? 'bg-green-100 text-green-900' : 'hover:bg-stone-50'
                  }`}
                  onClick={() => {
                    onRowClick(id);
                  }}
                >
                  <td className="px-1">
                    {/* For the keyboard. Its click reaches the row, so it needs no handler. */}
                    <button
                      type="button"
                      className="rounded font-medium focus-visible:outline-2 focus-visible:outline-green-700"
                    >
                      {original.number}
                    </button>
                  </td>
                  <td className="px-1">{original.owner}</td>
                  <td className="px-1">{original.roCode}</td>
                  <td className="px-1">{original.county}</td>
                  <td className="px-1">{original.locality}</td>
                  <td className="px-1 tabular-nums">{formatHectares(original.areaHa)}</td>
                  <td className="px-1">{original.cropName}</td>
                  <td className="px-1">{original.statusName}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {clientParcels.length === 0 && (
          <p className="p-4 text-center text-sm text-stone-600">{t('tableNoParcels')}</p>
        )}
        {clientParcels.length > 0 && rows.length === 0 && (
          <div className="flex flex-col items-center gap-2 p-4 text-sm text-stone-600">
            <p>{t('tableNoMatch')}</p>
            <button
              type="button"
              className="rounded border border-stone-300 px-3 py-1 hover:bg-stone-100"
              onClick={() => {
                setFilters(NO_TABLE_FILTERS);
              }}
            >
              {t('tableClearFilters')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
