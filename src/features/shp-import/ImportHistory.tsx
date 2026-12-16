import { useTranslation } from 'react-i18next';
import { formatDateTime, NO_VALUE } from '@/lib/format';
import { useDemoUsers, useScopedData } from '@/store';

/** The columns in their order, with widths that add up to the whole table. */
const COLUMNS = [
  { label: 'history.file', width: 'w-[18%]' },
  { label: 'client', width: 'w-[15%]' },
  { label: 'roIdentifier', width: 'w-[10%]' },
  { label: 'history.user', width: 'w-[14%]' },
  { label: 'history.date', width: 'w-[11%]' },
  { label: 'destination.parcels', width: 'w-[6%]' },
  { label: 'history.warnings', width: 'w-[26%]' },
] as const;

/** Every import in the scope of the user, newest first. */
export function ImportHistory() {
  const { t } = useTranslation('shpImport');
  const { imports, parcels, roIdentifiers, companies, farmers } = useScopedData();
  const users = useDemoUsers();
  // Ids have a type prefix, so a company and a farmer never have the same one.
  const clients = [...companies, ...farmers];
  // Imports are only ever appended. A sort by time would go wrong when the clock was set back.
  const newestFirst = [...imports].reverse();

  return (
    <section aria-label={t('history.title')} className="space-y-3 border-t border-stone-200 p-4">
      <h2 className="text-sm font-semibold text-stone-800">{t('history.title')}</h2>
      {newestFirst.length === 0 ? (
        <p className="text-sm text-stone-600">{t('history.none')}</p>
      ) : (
        // Fixed widths, so that a long file name or warning wraps and the screen keeps its width.
        <table className="w-full table-fixed text-left text-xs break-words">
          <thead className="bg-stone-100 text-stone-600">
            <tr className="h-7">
              {COLUMNS.map(({ label, width }) => (
                <th key={label} className={`px-2 font-medium ${width}`}>
                  {t(label)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {newestFirst.map((record) => {
              const ro = roIdentifiers.find(({ id }) => id === record.roIdentifierId);
              const client = clients.find(({ id }) => id === ro?.owner.id);
              const user = users.find(({ id }) => id === record.importedByUserId);
              return (
                <tr key={record.id} className="border-b border-stone-100 align-top">
                  <td className="px-2 py-1.5 font-medium">{record.fileName}</td>
                  <td className="px-2 py-1.5">{client?.name ?? NO_VALUE}</td>
                  <td className="px-2 py-1.5">{ro?.code ?? NO_VALUE}</td>
                  <td className="px-2 py-1.5">{user?.name ?? NO_VALUE}</td>
                  <td className="px-2 py-1.5">{formatDateTime(record.importedAt)}</td>
                  <td className="px-2 py-1.5">
                    {parcels.filter(({ importId }) => importId === record.id).length}
                  </td>
                  <td className="px-2 py-1.5">
                    {record.warnings.length === 0 ? (
                      NO_VALUE
                    ) : (
                      <ul className="space-y-1">
                        {record.warnings.map((warning) => (
                          <li key={warning}>{warning}</li>
                        ))}
                      </ul>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
