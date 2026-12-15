import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import { createAppStore } from '@/store/createAppStore';
import { NO_PARCEL_FILTERS } from '@/store/slices/ui';

const data = generateSeed({ referenceDate: '2026-06-01' });
const noStorage = () => ({ getItem: () => null, setItem: () => {}, removeItem: () => {} });

const PARCEL = { selectedParcelId: 'parcel-001', selectedBlockId: null };
const BLOCK = { selectedParcelId: null, selectedBlockId: 'IL-0001' };
const NOTHING = { selectedParcelId: null, selectedBlockId: null };
const FILTERS = { search: 'amara', county: 'Ialomița', crop: 'wheat', status: 'insured' } as const;

describe('map selection', () => {
  it('holds either a block or a parcel, whichever was selected last', () => {
    const store = createAppStore(data, noStorage);
    const { selectParcel, selectBlock } = store.getState();
    selectParcel('parcel-001');
    expect(store.getState()).toMatchObject(PARCEL);
    selectBlock('IL-0001');
    expect(store.getState()).toMatchObject(BLOCK);
    selectParcel('parcel-001');
    expect(store.getState()).toMatchObject(PARCEL);
  });

  it('loses only its own kind when a block or a parcel is cleared', () => {
    const store = createAppStore(data, noStorage);
    const { selectParcel, selectBlock } = store.getState();
    selectParcel('parcel-001');
    selectBlock(null);
    expect(store.getState()).toMatchObject(PARCEL);
    selectBlock('IL-0001');
    selectParcel(null);
    expect(store.getState()).toMatchObject(BLOCK);
  });

  it('loses a block, for good, when the blocks layer is turned off', () => {
    const store = createAppStore(data, noStorage);
    const { selectBlock, setLayerVisible } = store.getState();
    selectBlock('IL-0001');
    setLayerVisible('physicalBlocks', false);
    expect(store.getState()).toMatchObject(NOTHING);
    setLayerVisible('physicalBlocks', true);
    expect(store.getState()).toMatchObject(NOTHING);
  });

  it('keeps a parcel when the blocks layer is turned off', () => {
    const store = createAppStore(data, noStorage);
    store.getState().selectParcel('parcel-001');
    store.getState().setLayerVisible('physicalBlocks', false);
    expect(store.getState()).toMatchObject(PARCEL);
  });

  it('keeps a block when another layer changes or the blocks layer is turned on', () => {
    const store = createAppStore(data, noStorage);
    const { selectBlock, setLayerVisible } = store.getState();
    selectBlock('IL-0001');
    setLayerVisible('parcels', false);
    setLayerVisible('physicalBlocks', true);
    expect(store.getState()).toMatchObject(BLOCK);
  });

  it('loses a parcel, for good, when the parcel layer is turned off', () => {
    const store = createAppStore(data, noStorage);
    const { selectParcel, setLayerVisible } = store.getState();
    selectParcel('parcel-001');
    setLayerVisible('parcels', false);
    expect(store.getState()).toMatchObject(NOTHING);
    setLayerVisible('parcels', true);
    expect(store.getState()).toMatchObject(NOTHING);
  });

  it('loses a parcel, for good, when the client filter excludes it', () => {
    const store = createAppStore(data, noStorage);
    const { selectParcel, setClientFilter } = store.getState();
    // Parcel 001 belongs to farmer-02.
    selectParcel('parcel-001');
    setClientFilter({ kind: 'company', id: 'company-01' });
    expect(store.getState()).toMatchObject(NOTHING);
    setClientFilter(null);
    expect(store.getState()).toMatchObject(NOTHING);
  });

  it('keeps a parcel when the client filter includes it or is cleared', () => {
    const store = createAppStore(data, noStorage);
    const { selectParcel, setClientFilter } = store.getState();
    selectParcel('parcel-001');
    setClientFilter({ kind: 'farmer', id: 'farmer-02' });
    expect(store.getState()).toMatchObject(PARCEL);
    setClientFilter(null);
    expect(store.getState()).toMatchObject(PARCEL);
  });

  it('keeps a block under any client filter', () => {
    const store = createAppStore(data, noStorage);
    store.getState().selectBlock('IL-0001');
    store.getState().setClientFilter({ kind: 'farmer', id: 'farmer-02' });
    expect(store.getState()).toMatchObject(BLOCK);
  });
});

describe('table filters', () => {
  it('change one at a time', () => {
    const store = createAppStore(data, noStorage);
    store.getState().setParcelFilters({ search: 'amara' });
    store.getState().setParcelFilters({ county: 'Ialomița' });
    expect(store.getState().parcelFilters).toEqual({
      ...NO_PARCEL_FILTERS,
      search: 'amara',
      county: 'Ialomița',
    });
  });

  it('keep the selected parcel', () => {
    const store = createAppStore(data, noStorage);
    store.getState().selectParcel('parcel-001');
    store.getState().setParcelFilters(FILTERS);
    expect(store.getState()).toMatchObject(PARCEL);
  });

  it('are cleared by an account switch and by a demo reset', () => {
    const store = createAppStore(data, noStorage);
    const { setParcelFilters, switchUser, resetDemoData } = store.getState();
    setParcelFilters(FILTERS);
    switchUser('user-farmer');
    expect(store.getState().parcelFilters).toEqual(NO_PARCEL_FILTERS);
    setParcelFilters(FILTERS);
    resetDemoData();
    expect(store.getState().parcelFilters).toEqual(NO_PARCEL_FILTERS);
  });
});

describe('open boundary edit', () => {
  it('is closed at the start, and is never stored', () => {
    let stored = '';
    const storage = () => ({
      ...noStorage(),
      setItem: (_key: string, text: string) => {
        stored = text;
      },
    });
    const store = createAppStore(data, storage);
    expect(store.getState().boundaryEditOpen).toBe(false);
    store.getState().setBoundaryEditOpen(true);
    expect(store.getState().boundaryEditOpen).toBe(true);
    expect(stored).toContain('currentUserId');
    expect(stored).not.toContain('boundaryEditOpen');
    store.getState().setBoundaryEditOpen(false);
    expect(store.getState().boundaryEditOpen).toBe(false);
  });
});
