import { AccessDeniedError, hasPermission } from '@/auth/permissions';
import { correctedRoCode, isRoIdentifierUsed } from '@/domain/roCode';
import type { Company, DemoData, Farmer, Holding, RoIdentifier } from '@/domain/types';
import { RefusedError } from '@/lib/errors';
import { newId } from '@/lib/ids';
import { currentUser, requirePermission } from '../guards';
import { filterParcels, scopeData, type ScopedData } from '../scope';
import type { AppState, ClientFilter, ClientsSlice, Draft, SliceCreator } from '../types';

// `features/clients/clientForm.ts` repeats these two rules, because it cannot import this file.
const comparable = (text: string) => text.trim().toLowerCase();
/** "RO" in front of a CUI makes no difference. */
const comparableTaxId = (text: string) => comparable(text).replace(/^ro\s*/, '');

function requireKnownId(records: readonly { id: string }[], id: string | undefined): void {
  if (id !== undefined && !records.some((record) => record.id === id)) {
    throw new AccessDeniedError('unknown id');
  }
}

/** Refuses a draft with the same key as another record. Its own record does not count. */
function requireUnique<T extends { id?: string }>(
  records: readonly T[],
  draft: T,
  keyOf: (record: T) => string,
): void {
  const key = keyOf(draft);
  if (records.some((record) => record.id !== draft.id && keyOf(record) === key)) {
    throw new RefusedError('duplicate');
  }
}

function requireRoCode(typed: string): string {
  const code = correctedRoCode(typed);
  if (code === null) throw new RefusedError('invalidRoCode');
  return code;
}

/** A changed record keeps its place; a new one comes last. */
function withRecord<T extends { id: string }>(records: readonly T[], saved: T): T[] {
  return records.some(({ id }) => id === saved.id)
    ? records.map((record) => (record.id === saved.id ? saved : record))
    : [...records, saved];
}

function isVisible(scoped: ScopedData, { kind, id }: ClientFilter): boolean {
  const records = {
    holding: scoped.holdings,
    company: scoped.companies,
    farmer: scoped.farmers,
    roIdentifier: scoped.roIdentifiers,
  }[kind];
  return records.some((record) => record.id === id);
}

/**
 * The client filter and the selected parcel that the current user keeps with the new data. The
 * filter stays while its own node is visible, the parcel while the filter contains it.
 */
function visibleSelection(
  state: AppState,
  data: DemoData,
): Pick<AppState, 'clientFilter' | 'selectedParcelId'> {
  // The user also comes from the new data, because a change can be about the own access.
  const scoped = scopeData(data, currentUser({ ...state, data }));
  const { clientFilter: filter, selectedParcelId } = state;
  const clientFilter = filter && isVisible(scoped, filter) ? filter : null;
  const keepsParcel = filterParcels(scoped, clientFilter).some(({ id }) => id === selectedParcelId);
  return { clientFilter, selectedParcelId: keepsParcel ? selectedParcelId : null };
}

// Client actions start with requirePermission(get(), 'clients.manage').
export const createClientsSlice: SliceCreator<ClientsSlice> = (set, get) => ({
  saveHolding: (draft) => {
    const state = get();
    requirePermission(state, 'clients.manage');
    const { holdings } = state.data;
    requireKnownId(holdings, draft.id);
    requireUnique<Draft<Holding>>(holdings, draft, ({ name }) => comparable(name));
    const saved: Holding = { ...draft, id: draft.id ?? newId('holding') };
    set({ data: { ...state.data, holdings: withRecord(holdings, saved) } });
    return saved.id;
  },
  saveCompany: (draft) => {
    const state = get();
    requirePermission(state, 'clients.manage');
    const { companies } = state.data;
    requireKnownId(companies, draft.id);
    requireUnique<Draft<Company>>(companies, draft, ({ name }) => comparable(name));
    requireUnique<Draft<Company>>(companies, draft, ({ taxId }) => comparableTaxId(taxId));
    const saved: Company = { ...draft, id: draft.id ?? newId('company') };
    const data = { ...state.data, companies: withRecord(companies, saved) };
    // A company that leaves the filtered holding takes its parcels off the map.
    set({ data, ...visibleSelection(state, data) });
    return saved.id;
  },
  saveFarmer: (draft) => {
    const state = get();
    requirePermission(state, 'clients.manage');
    const { farmers } = state.data;
    requireKnownId(farmers, draft.id);
    // Two farmers can have the same name, so only the CNP is unique.
    requireUnique<Draft<Farmer>>(farmers, draft, ({ cnp }) => comparable(cnp));
    const saved: Farmer = { ...draft, id: draft.id ?? newId('farmer') };
    set({ data: { ...state.data, farmers: withRecord(farmers, saved) } });
    return saved.id;
  },
  addRoIdentifier: ({ code, owner }) => {
    const state = get();
    requirePermission(state, 'clients.manage');
    const { companies, farmers, roIdentifiers } = state.data;
    requireKnownId(owner.kind === 'company' ? companies : farmers, owner.id);
    // Always a new id, so that this action never changes an existing RO identifier.
    const saved: RoIdentifier = { id: newId('ro'), code: requireRoCode(code), owner };
    requireUnique(roIdentifiers, saved, (ro) => ro.code);
    if (roIdentifiers.some((ro) => ro.owner.kind === owner.kind && ro.owner.id === owner.id)) {
      throw new RefusedError('secondRoCode');
    }
    set({ data: { ...state.data, roIdentifiers: [...roIdentifiers, saved] } });
    return saved.id;
  },
  correctRoIdentifier: (roIdentifierId, code) => {
    const state = get();
    requirePermission(state, 'clients.manage');
    const { roIdentifiers } = state.data;
    const ro = roIdentifiers.find(({ id }) => id === roIdentifierId);
    if (!ro) throw new AccessDeniedError('unknown id');
    if (isRoIdentifierUsed(state.data, ro.id)) throw new RefusedError('usedRoCode');
    const saved: RoIdentifier = { ...ro, code: requireRoCode(code) };
    requireUnique(roIdentifiers, saved, (other) => other.code);
    set({ data: { ...state.data, roIdentifiers: withRecord(roIdentifiers, saved) } });
  },
  updateUserAccess: (userId, { permissions, scope }) => {
    const state = get();
    requirePermission(state, 'users.manage');
    requireKnownId(state.data.users, userId);
    const users = state.data.users.map((user) =>
      user.id === userId ? { ...user, permissions, scope } : user,
    );
    if (!users.some((user) => hasPermission(user, 'users.manage'))) {
      throw new RefusedError('lastAdministrator');
    }
    const data = { ...state.data, users };
    set({ data, ...visibleSelection(state, data) });
  },
});
