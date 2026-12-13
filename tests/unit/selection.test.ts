import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import { createAppStore } from '@/store/createAppStore';

const data = generateSeed({ referenceDate: '2026-06-01' });
const noStorage = () => ({ getItem: () => null, setItem: () => {}, removeItem: () => {} });

const PARCEL = { selectedParcelId: 'parcel-001', selectedBlockId: null };
const BLOCK = { selectedParcelId: null, selectedBlockId: 'IL-0001' };
const NOTHING = { selectedParcelId: null, selectedBlockId: null };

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
});
