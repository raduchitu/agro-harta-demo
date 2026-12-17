import { useTranslation } from 'react-i18next';
import { formatDate, formatHectares, NO_VALUE } from '@/lib/format';
import type { InsuranceRow } from './insuranceFigures';
import { formatRon } from './policyForm';

const COLUMNS = [
  'number',
  'owner',
  'county',
  'crop',
  'area',
  'status',
  'policyNumber',
  'provider',
  'product',
  'insuredArea',
  'insuredCrop',
  'amount',
  'startsOn',
  'endsOn',
] as const;

interface InsuranceTableProps {
  rows: InsuranceRow[];
  /** Called for a click on a row. */
  onOpen: (parcelId: string) => void;
}

/** One row per parcel: its values, then the fields of its policy, empty without a policy. */
export function InsuranceTable({ rows, onOpen }: InsuranceTableProps) {
  const { t } = useTranslation(['insurance', 'common']);
  return (
    <div className="overflow-x-auto">
      <table aria-label={t('overview.table')} className="w-full text-left text-xs">
        <thead className="bg-stone-100 text-stone-600">
          <tr className="h-7">
            {COLUMNS.map((column) => (
              <th key={column} className="px-1 font-medium whitespace-nowrap">
                {t(`overview.columns.${column}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ id, number, owner, county, crop, areaHa, status, policy }) => (
            <tr
              key={id}
              className="h-7 cursor-pointer border-b border-stone-100 hover:bg-stone-50"
              onClick={() => {
                onOpen(id);
              }}
            >
              <td className="px-1">
                {/* For the keyboard. Its click reaches the row, so it needs no handler. */}
                <button
                  type="button"
                  className="rounded font-medium focus-visible:outline-2 focus-visible:outline-green-700"
                >
                  {number}
                </button>
              </td>
              <td className="px-1">{owner}</td>
              <td className="px-1">{county}</td>
              <td className="px-1">{crop ? t(`common:crop.${crop}`) : NO_VALUE}</td>
              <td className="px-1 tabular-nums">{formatHectares(areaHa)}</td>
              <td className="px-1">{t(`common:coverage.${status}`)}</td>
              <td className="px-1">{policy?.policyNumber}</td>
              <td className="px-1">{policy?.provider}</td>
              <td className="px-1">{policy?.product}</td>
              <td className="px-1 tabular-nums">
                {policy && formatHectares(policy.insuredAreaHa)}
              </td>
              <td className="px-1">{policy && t(`common:crop.${policy.insuredCrop}`)}</td>
              <td className="px-1 tabular-nums">{policy && formatRon(policy.insuredAmountRon)}</td>
              <td className="px-1 tabular-nums">{policy && formatDate(policy.startsOn)}</td>
              <td className="px-1 tabular-nums">{policy && formatDate(policy.endsOn)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
