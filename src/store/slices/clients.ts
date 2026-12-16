import { AccessDeniedError } from '@/auth/permissions';
import type { Company, Farmer, Holding } from '@/domain/types';
import { NotImplementedError, RefusedError } from '@/lib/errors';
import { newId } from '@/lib/ids';
import { requirePermission } from '../guards';
import { filterParcels, scopeData } from '../scope';
import type { ClientsSlice, Draft, SliceCreator } from '../types';

// `features/clients/clientForm.ts` repeats these two rules, because it cannot import this file.
const comparable = (text: string) => text.trim().toLowerCase();
/** "RO" in front of a CUI makes no difference. */
const comparableTaxId = (text: string) => comparable(text).replace(/^ro\s*/, '');

function requireKnownId(records: readonly { id: string }[], id: string | undefined): void {
  if (id !== undefined && !records.some((record) => record.id === id)) {
    throw new AccessDeniedError('unknown client');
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

/** A changed record keeps its place; a new one comes last. */
function withRecord<T extends { id: string }>(records: readonly T[], saved: T): T[] {
  return records.some(({ id }) => id === saved.id)
    ? records.map((record) => (record.id === saved.id ? saved : record))
    : [...records, saved];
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
    const user = requirePermission(state, 'clients.manage');
    const { companies } = state.data;
    requireKnownId(companies, draft.id);
    requireUnique<Draft<Company>>(companies, draft, ({ name }) => comparable(name));
    requireUnique<Draft<Company>>(companies, draft, ({ taxId }) => comparableTaxId(taxId));
    const saved: Company = { ...draft, id: draft.id ?? newId('company') };
    const data = { ...state.data, companies: withRecord(companies, saved) };
    // A company that leaves the filtered holding takes its parcels off the map, and a parcel that
    // is not on the map cannot stay selected.
    const keepsParcel = filterParcels(scopeData(data, user), state.clientFilter).some(
      ({ id }) => id === state.selectedParcelId,
    );
    set({ data, selectedParcelId: keepsParcel ? state.selectedParcelId : null });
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
  /* v8 ignore start -- stubs: remove this pair with the story that implements them. */
  // TODO(4.2): RO codes are unique.
  addRoIdentifier: () => {
    throw new NotImplementedError('4.2');
  },
  // TODO(4.2): requires 'users.manage'.
  updateUserAccess: () => {
    throw new NotImplementedError('4.2');
  },
  /* v8 ignore stop */
});
