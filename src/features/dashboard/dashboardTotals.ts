import {
  CROP_TYPES,
  type CoverageStatus,
  type CropType,
  type IsoDateTime,
  type RoIdentifier,
} from '@/domain/types';
import type { ClientFilter, ParcelSummary, ScopedData } from '@/store';

/** Clients in the scope, or the chosen client and those under it. */
export interface ClientCounts {
  holdings: number;
  companies: number;
  farmers: number;
}

/** One group of a chart: unrounded hectares. */
export interface CropGroup {
  /** `null` for the parcels without a crop. */
  crop: CropType | null;
  areaHa: number;
}

export interface StatusGroup {
  status: CoverageStatus;
  areaHa: number;
}

/** What the dashboard shows of one import. */
export interface RecentImport {
  id: string;
  fileName: string;
  /** The company or farmer that holds the APIA code, `null` if it is not in the scope. */
  client: string | null;
  importedAt: IsoDateTime;
}

/** The order of the status chart. */
const STATUS_ORDER: CoverageStatus[] = ['insured', 'attention', 'uninsured'];

/** How many imports the dashboard lists. */
export const RECENT_IMPORT_COUNT = 5;

const count = (found: boolean): number => (found ? 1 : 0);

/**
 * Counts the clients of the scope, or the chosen client and those under it. An APIA code counts as
 * its owner. A choice outside the scope counts nothing.
 */
export function clientCounts(scoped: ScopedData, filter: ClientFilter | null): ClientCounts {
  const { holdings, companies, farmers, roIdentifiers } = scoped;
  const none: ClientCounts = { holdings: 0, companies: 0, farmers: 0 };
  if (!filter) {
    return { holdings: holdings.length, companies: companies.length, farmers: farmers.length };
  }
  switch (filter.kind) {
    case 'holding':
      if (!holdings.some(({ id }) => id === filter.id)) return none;
      return {
        ...none,
        holdings: 1,
        companies: companies.filter(({ holdingId }) => holdingId === filter.id).length,
      };
    case 'company':
      return { ...none, companies: count(companies.some(({ id }) => id === filter.id)) };
    case 'farmer':
      return { ...none, farmers: count(farmers.some(({ id }) => id === filter.id)) };
    case 'roIdentifier': {
      const owner = roIdentifiers.find(({ id }) => id === filter.id)?.owner;
      return owner ? clientCounts(scoped, owner) : none;
    }
  }
}

/** Hectares per current crop: the crops with parcels in `CROP_TYPES` order, then those without. */
export function cropGroups(summaries: ParcelSummary[]): CropGroup[] {
  const sumOf = (crop: CropType | null): CropGroup => ({
    crop,
    areaHa: summaries
      .filter((summary) => summary.crop === crop)
      .reduce((sum, { areaHa }) => sum + areaHa, 0),
  });
  const present = new Set(summaries.map(({ crop }) => crop));
  const crops: (CropType | null)[] = CROP_TYPES.filter((type) => present.has(type));
  return [...crops, ...(present.has(null) ? [null] : [])].map(sumOf);
}

/** Hectares per coverage status, always all three, so that the chart reads the same each time. */
export function statusGroups(summaries: ParcelSummary[]): StatusGroup[] {
  return STATUS_ORDER.map((status) => ({
    status,
    areaHa: summaries
      .filter((summary) => summary.status === status)
      .reduce((sum, { areaHa }) => sum + areaHa, 0),
  }));
}

/**
 * Whether the APIA code is under the chosen client. The same rule as `filterParcels` in the store,
 * which does not export it; a unit test keeps the two in step.
 */
function isUnderChoice(
  ro: RoIdentifier,
  filter: ClientFilter,
  companies: ScopedData['companies'],
): boolean {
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

/** The newest imports of the scope, or of the APIA codes under the chosen client, newest first. */
export function recentImports(
  { imports, roIdentifiers, companies, farmers }: ScopedData,
  filter: ClientFilter | null,
): RecentImport[] {
  // Ids have a type prefix, so a company and a farmer never have the same one.
  const clients = [...companies, ...farmers];
  const codes = filter
    ? roIdentifiers.filter((ro) => isUnderChoice(ro, filter, companies))
    : roIdentifiers;
  // Imports are only ever appended, so the newest is the last, as in the import history.
  return [...imports]
    .reverse()
    .flatMap((record) => {
      const ro = codes.find(({ id }) => id === record.roIdentifierId);
      if (!ro) return [];
      const client = clients.find(({ id }) => id === ro.owner.id);
      return [
        {
          id: record.id,
          fileName: record.fileName,
          client: client?.name ?? null,
          importedAt: record.importedAt,
        },
      ];
    })
    .slice(0, RECENT_IMPORT_COUNT);
}
