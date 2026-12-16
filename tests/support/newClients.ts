/** Clients without an APIA code. The demo data has none. */
import type { OwnerRef } from '@/domain/types';
import type { AppState } from '@/store/types';

/** `number` makes the name and the CUI unique within a test. */
export function addCompany(state: AppState, number = 1): OwnerRef {
  const id = state.saveCompany({
    name: `Companie Test ${String(number)}`,
    taxId: `TEST-000${String(number)}`,
    county: 'Dolj',
    holdingId: null,
  });
  return { kind: 'company', id };
}

export function addFarmer(state: AppState): OwnerRef {
  const id = state.saveFarmer({ name: 'Fermier Test', cnp: 'TEST-1001', county: 'Olt' });
  return { kind: 'farmer', id };
}
