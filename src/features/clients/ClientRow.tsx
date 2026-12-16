import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import type { ClientFilter, ScopedData } from '@/store';
import type { EditedClient } from './clientForm';
import type { ClientNode } from './clientNodes';

/** The client of a node, or `null` for an RO identifier. */
function clientOf(scoped: ScopedData, { kind, id }: ClientFilter): EditedClient | null {
  switch (kind) {
    case 'holding':
      return { type: kind, record: scoped.holdings.find((holding) => holding.id === id) };
    case 'company':
      return { type: kind, record: scoped.companies.find((company) => company.id === id) };
    case 'farmer':
      return { type: kind, record: scoped.farmers.find((farmer) => farmer.id === id) };
    case 'roIdentifier':
      return null;
  }
}

/** The element id of the "Modifică" button of a client. */
export const editButtonId = (clientId: string) => `edit-${clientId}`;

interface ClientRowProps {
  node: ClientNode;
  scoped: ScopedData;
  /** The ids of the collapsed nodes of the whole hierarchy. */
  collapsed: ReadonlySet<string>;
  onToggle: (id: string) => void;
  /** `null` for a user who cannot manage clients: then no row has an edit button. */
  onEdit: ((client: EditedClient) => void) | null;
}

/** One client or RO identifier, and below it the rows that belong to it. */
export function ClientRow({ node, ...shared }: ClientRowProps) {
  const { t } = useTranslation(['clients', 'common']);
  const { scoped, collapsed, onToggle, onEdit } = shared;
  const childrenId = useId();
  const { name, filter, parcelCount, children } = node;
  const client = clientOf(scoped, filter);
  const hasChildren = children.length > 0;
  const expanded = !collapsed.has(filter.id);

  return (
    <li>
      <div className="flex items-center gap-3 border-b border-stone-200 py-2">
        {hasChildren ? (
          <button
            type="button"
            aria-label={t('treeToggle', { name })}
            aria-expanded={expanded}
            aria-controls={childrenId}
            className="w-6 shrink-0 rounded py-1 text-stone-500 hover:text-stone-800"
            onClick={() => {
              onToggle(filter.id);
            }}
          >
            <span aria-hidden className={`inline-block ${expanded ? 'rotate-90' : ''}`}>
              ›
            </span>
          </button>
        ) : (
          <span className="w-6 shrink-0" />
        )}
        <div className="min-w-0 flex-1 break-words">
          <p className={client ? 'font-medium' : undefined}>{name}</p>
          {client?.type === 'company' && client.record && (
            <p className="text-stone-500">
              {t('companyDetails', {
                taxId: client.record.taxId,
                county: client.record.county,
              })}
            </p>
          )}
          {client?.type === 'farmer' && client.record && (
            <p className="text-stone-500">
              {t('farmerDetails', { cnp: client.record.cnp, county: client.record.county })}
            </p>
          )}
        </div>
        <span className="shrink-0 tabular-nums">{t('parcelCount', { count: parcelCount })}</span>
        {onEdit && (
          // The same width without a button, so that the parcel counts stay in one column.
          <div className="flex w-24 shrink-0 justify-end">
            {client && (
              <Button
                id={editButtonId(filter.id)}
                aria-label={t('editLabel', { name })}
                onClick={() => {
                  onEdit(client);
                }}
              >
                {t('common:edit')}
              </Button>
            )}
          </div>
        )}
      </div>
      {hasChildren && (
        <ul id={childrenId} hidden={!expanded} className="pl-6">
          {children.map((child) => (
            <ClientRow key={child.filter.id} node={child} {...shared} />
          ))}
        </ul>
      )}
    </li>
  );
}
