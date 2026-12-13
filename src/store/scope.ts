/** Ownership-scoped reads. Every parcel query in the application starts here (AD-2). */
import { canAccessOwner } from '@/auth/permissions';
import type {
  Company,
  DemoData,
  Farmer,
  Holding,
  Parcel,
  RoIdentifier,
  User,
} from '@/domain/types';
import type { ClientFilter } from './types';

/** Tables that contain client data, reduced to what one user may see. */
export type ScopedData = Omit<DemoData, 'users' | 'physicalBlocks'>;

export function scopeData(data: DemoData, user: User): ScopedData {
  const roIdentifiers = data.roIdentifiers.filter((ro) => canAccessOwner(user, ro.owner));
  const roIds = new Set(roIdentifiers.map(({ id }) => id));
  const parcels = data.parcels.filter(({ roIdentifierId }) => roIds.has(roIdentifierId));
  const parcelIds = new Set(parcels.map(({ id }) => id));
  const ofVisibleParcel = ({ parcelId }: { parcelId: string }): boolean => parcelIds.has(parcelId);

  const companies: Company[] = data.companies.filter(({ id }) =>
    canAccessOwner(user, { kind: 'company', id }),
  );
  const farmers: Farmer[] = data.farmers.filter(({ id }) =>
    canAccessOwner(user, { kind: 'farmer', id }),
  );
  // A company user sees the name of the parent holding, but not its other companies.
  const holdings: Holding[] = data.holdings.filter(
    ({ id }) => user.scope === 'all' || companies.some(({ holdingId }) => holdingId === id),
  );

  return {
    holdings,
    companies,
    farmers,
    roIdentifiers,
    imports: data.imports.filter(({ roIdentifierId }) => roIds.has(roIdentifierId)),
    parcels,
    crops: data.crops.filter(ofVisibleParcel),
    treatments: data.treatments.filter(ofVisibleParcel),
    observations: data.observations.filter(ofVisibleParcel),
    policies: data.policies.filter(ofVisibleParcel),
  };
}

function isUnderFilter(ro: RoIdentifier, filter: ClientFilter, companies: Company[]): boolean {
  switch (filter.kind) {
    case 'holding':
      return (
        ro.owner.kind === 'company' &&
        companies.some(({ id, holdingId }) => id === ro.owner.id && holdingId === filter.id)
      );
    case 'company':
    case 'farmer':
      return ro.owner.kind === filter.kind && ro.owner.id === filter.id;
    case 'roIdentifier':
      return ro.id === filter.id;
  }
}

/**
 * Narrows parcels that are already scoped, so a filter can never reveal another client's data.
 * A filter outside the scope matches nothing.
 */
export function filterParcels(
  { companies, roIdentifiers, parcels }: ScopedData,
  filter: ClientFilter | null,
): Parcel[] {
  if (!filter) return parcels;
  const roIds = new Set(
    roIdentifiers.filter((ro) => isUnderFilter(ro, filter, companies)).map(({ id }) => id),
  );
  return parcels.filter(({ roIdentifierId }) => roIds.has(roIdentifierId));
}
