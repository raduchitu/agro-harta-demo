/** The hierarchy of the user's clients, for the tree of the map and the clients screen. */
import type { OwnerRef } from '@/domain/types';
import type { ClientFilter, ScopedData } from '@/store';

export interface ClientNode {
  name: string;
  /** The client or the RO identifier. The tree of the map filters by it. */
  filter: ClientFilter;
  parcelCount: number;
  children: ClientNode[];
}

function parentNode(name: string, filter: ClientFilter, children: ClientNode[]): ClientNode {
  const parcelCount = children.reduce((sum, child) => sum + child.parcelCount, 0);
  return { name, filter, parcelCount, children };
}

/** Top level: holdings, then independent companies, then farmers. */
export function buildTree(scoped: ScopedData): ClientNode[] {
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
