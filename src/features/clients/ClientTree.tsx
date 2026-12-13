import { useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PanelSection } from '@/components/ui/PanelSection';
import type { OwnerRef } from '@/domain/types';
import { useCurrentUser, useScopedData, useUi, type ClientFilter, type ScopedData } from '@/store';

interface ClientNode {
  name: string;
  /** What a click on this node selects. */
  filter: ClientFilter;
  parcelCount: number;
  children: ClientNode[];
}

function parentNode(name: string, filter: ClientFilter, children: ClientNode[]): ClientNode {
  const parcelCount = children.reduce((sum, child) => sum + child.parcelCount, 0);
  return { name, filter, parcelCount, children };
}

/** Top level: holdings, then independent companies, then farmers. */
function buildTree(scoped: ScopedData): ClientNode[] {
  const ownerNode = (name: string, owner: OwnerRef): ClientNode => {
    const roNodes = scoped.roIdentifiers
      .filter((ro) => ro.owner.kind === owner.kind && ro.owner.id === owner.id)
      .map(({ id, code }) => ({
        name: code,
        filter: { kind: 'roIdentifier' as const, id },
        parcelCount: scoped.parcels.filter(({ roIdentifierId }) => roIdentifierId === id).length,
        children: [],
      }));
    return parentNode(name, owner, roNodes);
  };
  const companyNodes = (parentId: string | null): ClientNode[] =>
    scoped.companies
      .filter(({ holdingId }) => holdingId === parentId)
      .map(({ id, name }) => ownerNode(name, { kind: 'company', id }));

  return [
    ...scoped.holdings.map(({ id, name }) =>
      parentNode(name, { kind: 'holding', id }, companyNodes(id)),
    ),
    ...companyNodes(null),
    ...scoped.farmers.map(({ id, name }) => ownerNode(name, { kind: 'farmer', id })),
  ];
}

/** Marks a row whose own list is collapsed and hides the selected node. */
const HIDES_SELECTED =
  'has-[+ul[hidden]_[aria-current=true]]:bg-green-50 has-[+ul[hidden]_[aria-current=true]]:text-green-900';

function TreeItem({ node }: { node: ClientNode }) {
  const { t } = useTranslation('clients');
  const selected = useUi(
    ({ clientFilter }) =>
      clientFilter?.kind === node.filter.kind && clientFilter.id === node.filter.id,
  );
  const setClientFilter = useUi((state) => state.setClientFilter);
  const [expanded, setExpanded] = useState(true);
  const childrenId = useId();
  const { name, parcelCount, children } = node;
  const hasChildren = children.length > 0;

  return (
    <li>
      <div
        className={`flex items-start rounded ${HIDES_SELECTED} ${
          selected ? 'bg-green-100 text-green-900' : 'hover:bg-stone-100'
        }`}
      >
        {hasChildren ? (
          <button
            type="button"
            aria-label={t('treeToggle', { name })}
            aria-expanded={expanded}
            aria-controls={childrenId}
            className="w-6 shrink-0 rounded py-1 text-stone-500 hover:text-stone-800"
            onClick={() => {
              setExpanded(!expanded);
            }}
          >
            <span aria-hidden className={`inline-block ${expanded ? 'rotate-90' : ''}`}>
              ›
            </span>
          </button>
        ) : (
          <span className="w-6 shrink-0" />
        )}
        <button
          type="button"
          aria-label={t('treeNode', { name, count: parcelCount })}
          aria-current={selected}
          className="flex min-w-0 flex-1 justify-between gap-2 rounded py-1 pr-2 text-left"
          onClick={() => {
            // A copy, so that a second click on the same node fits the map again.
            setClientFilter({ ...node.filter });
          }}
        >
          <span>{name}</span>
          <span className="tabular-nums">{parcelCount}</span>
        </button>
      </div>
      {hasChildren && (
        // Hidden, not removed, so that the nodes below keep their own expanded state.
        <ul id={childrenId} hidden={!expanded} className="pl-3">
          {children.map((child) => (
            <TreeItem key={child.filter.id} node={child} />
          ))}
        </ul>
      )}
    </li>
  );
}

/** The user's clients with parcel counts. A click narrows the map to one client. */
export function ClientTree() {
  const { t } = useTranslation('clients');
  const userId = useCurrentUser().id;
  const scoped = useScopedData();
  const tree = useMemo(() => buildTree(scoped), [scoped]);
  const isFiltered = useUi((state) => state.clientFilter !== null);
  const setClientFilter = useUi((state) => state.setClientFilter);

  return (
    <PanelSection
      title={t('treeTitle')}
      action={
        isFiltered && (
          <button
            type="button"
            // The negative margin keeps the tree in place when the button appears.
            className="-my-1 rounded px-1 py-1 text-xs font-medium text-green-800 hover:bg-green-100"
            onClick={() => {
              setClientFilter(null);
            }}
          >
            {t('clearFilter')}
          </button>
        )
      }
    >
      {/* Keyed, so that every level starts expanded for the new account after a switch. */}
      <ul key={userId} aria-label={t('treeTitle')} className="text-sm">
        {tree.map((node) => (
          <TreeItem key={node.filter.id} node={node} />
        ))}
      </ul>
    </PanelSection>
  );
}
