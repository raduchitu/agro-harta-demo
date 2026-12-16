/** Data that browsers stored before a client could have one APIA code only (E04-REQ-53). */
import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import type { OwnerRef } from '@/domain/types';
import { buildTree } from '@/features/clients/clientNodes';
import { RefusedError } from '@/lib/errors';
import { createAppStore, STORAGE_KEY, STORE_VERSION } from '@/store/createAppStore';
import { currentUser } from '@/store/guards';
import { scopeData } from '@/store/scope';
import { withTwoCodes } from '../support/twoCodes';

const seed = generateSeed({ referenceDate: '2026-06-01' });
const COMPANY: OwnerRef = { kind: 'company', id: 'company-01' };

const twoCodes = withTwoCodes(seed);
/** With a change of the user. */
const earlier = {
  ...twoCodes,
  holdings: [...twoCodes.holdings, { id: 'holding-99', name: 'Holding Test' }],
};

function storeWithEarlierData(currentUserId: string) {
  const stored = JSON.stringify({ state: { data: earlier, currentUserId }, version: 4 });
  return createAppStore(seed, () => ({
    getItem: (key) => (key === STORAGE_KEY ? stored : null),
    setItem: () => {},
    removeItem: () => {},
  }));
}

describe('stored data with two codes for one client', () => {
  it('is loaded unchanged, because the version of the store stays 4', () => {
    expect(STORE_VERSION).toBe(4);
    expect(storeWithEarlierData('user-admin').getState().data).toEqual(earlier);
  });

  it('shows the company user both codes with all 10 parcels', () => {
    const state = storeWithEarlierData('user-company').getState();
    const scoped = scopeData(state.data, currentUser(state));
    expect(scoped.parcels).toHaveLength(10);
    const company = buildTree(scoped)[0]?.children[0];
    expect(company?.children.map(({ name, parcelCount }) => [name, parcelCount])).toEqual([
      ['RO900000001', 6],
      ['RO900000002', 4],
    ]);
  });

  it('takes no third code', () => {
    const { getState } = storeWithEarlierData('user-admin');
    const before = getState().data;
    const add = () => getState().addRoIdentifier({ code: 'RO900000099', owner: COMPANY });
    expect(add).toThrow(expect.objectContaining({ reason: 'secondRoCode' }) as RefusedError);
    expect(getState().data).toBe(before);
  });
});
