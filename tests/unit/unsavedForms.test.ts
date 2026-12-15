import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import { createAppStore } from '@/store/createAppStore';
import type { ClientFilter } from '@/store/types';

const data = generateSeed({ referenceDate: '2026-06-01' });

// Parcel 016 belongs to company-01, parcel 001 to farmer-02.
const PARCEL_ID = 'parcel-016';
const OTHER_PARCEL_ID = 'parcel-017';
const OWN_CLIENT: ClientFilter = { kind: 'company', id: 'company-01' };
const OTHER_CLIENT: ClientFilter = { kind: 'farmer', id: 'farmer-02' };

let stored = '';
const storage = () => ({
  getItem: () => null,
  setItem: (_key: string, text: string) => {
    stored = text;
  },
  removeItem: () => {},
});

let store: ReturnType<typeof createAppStore>;
const state = () => store.getState();

beforeEach(() => {
  stored = '';
  store = createAppStore(data, storage);
  state().selectParcel(PARCEL_ID);
});

describe('unsaved parcel forms', () => {
  it('are tracked one by one', () => {
    expect(state().unsavedForms).toEqual([]);
    state().setFormUnsaved('crop', true);
    state().setFormUnsaved('policy', true);
    expect(state().unsavedForms).toEqual(['crop', 'policy']);
    state().setFormUnsaved('crop', false);
    expect(state().unsavedForms).toEqual(['policy']);
    state().setFormUnsaved('policy', false);
    expect(state().unsavedForms).toEqual([]);
  });

  it('are listed once, also when a form reports again', () => {
    state().setFormUnsaved('crop', true);
    state().setFormUnsaved('crop', true);
    expect(state().unsavedForms).toEqual(['crop']);
    state().setFormUnsaved('crop', false);
    state().setFormUnsaved('crop', false);
    expect(state().unsavedForms).toEqual([]);
  });

  it('are never stored', () => {
    state().setFormUnsaved('crop', true);
    state().askBeforeDiscard(null, () => {});
    expect(stored).toContain('currentUserId');
    expect(stored).not.toContain('unsavedForms');
    expect(stored).not.toContain('waitingAction');
  });

  it.each<[string, () => void]>([
    [
      'an account switch',
      () => {
        state().switchUser('user-farmer');
      },
    ],
    [
      'a demo reset',
      () => {
        state().resetDemoData();
      },
    ],
  ])('are cleared with the waiting action by %s', (_case, clear) => {
    state().setFormUnsaved('crop', true);
    state().askBeforeDiscard(null, () => {});
    clear();
    expect(state()).toMatchObject({ unsavedForms: [], waitingAction: null });
  });
});

describe('an action that closes the parcel forms', () => {
  it('runs at once while nothing is unsaved', () => {
    const action = vi.fn();
    state().askBeforeDiscard(OTHER_PARCEL_ID, action);
    expect(action).toHaveBeenCalledOnce();
    expect(state().waitingAction).toBeNull();
  });

  it('runs at once, and keeps the input, when the same parcel stays selected', () => {
    const action = vi.fn();
    state().setFormUnsaved('crop', true);
    state().askBeforeDiscard(PARCEL_ID, action);
    expect(action).toHaveBeenCalledOnce();
    expect(state()).toMatchObject({ unsavedForms: ['crop'], waitingAction: null });
  });

  it.each([OTHER_PARCEL_ID, null])('waits for the answer when it selects %s', (nextParcelId) => {
    const action = vi.fn();
    state().setFormUnsaved('crop', true);
    state().askBeforeDiscard(nextParcelId, action);
    expect(action).not.toHaveBeenCalled();
    expect(state().waitingAction).not.toBeNull();
  });

  it('is dropped by "cancel", which keeps the input', () => {
    const action = vi.fn();
    state().setFormUnsaved('crop', true);
    state().askBeforeDiscard(null, action);
    state().answerDiscard(false);
    expect(action).not.toHaveBeenCalled();
    expect(state()).toMatchObject({
      selectedParcelId: PARCEL_ID,
      unsavedForms: ['crop'],
      waitingAction: null,
    });
  });

  it('runs once after "confirm", with nothing unsaved any more', () => {
    const unsavedDuringAction: string[][] = [];
    state().setFormUnsaved('crop', true);
    state().setFormUnsaved('policy', true);
    state().askBeforeDiscard(OTHER_PARCEL_ID, () => {
      unsavedDuringAction.push(state().unsavedForms);
      state().selectParcel(OTHER_PARCEL_ID);
    });
    state().answerDiscard(true);
    // The dialog reports its close after a "confirm" too.
    state().answerDiscard(false);
    expect(unsavedDuringAction).toEqual([[]]);
    expect(state()).toMatchObject({
      selectedParcelId: OTHER_PARCEL_ID,
      unsavedForms: [],
      waitingAction: null,
    });
  });

  it('leaves nothing unsaved when "confirm" comes without a waiting action', () => {
    state().setFormUnsaved('crop', true);
    state().answerDiscard(true);
    expect(state().unsavedForms).toEqual([]);
  });
});

describe('the client filter and the parcel layer', () => {
  it('ask before another client takes the parcel away', () => {
    state().setClientFilter(OWN_CLIENT);
    state().setFormUnsaved('crop', true);

    state().setClientFilter(OTHER_CLIENT);
    expect(state()).toMatchObject({ clientFilter: OWN_CLIENT, selectedParcelId: PARCEL_ID });
    state().answerDiscard(false);
    expect(state()).toMatchObject({ clientFilter: OWN_CLIENT, selectedParcelId: PARCEL_ID });

    state().setClientFilter(OTHER_CLIENT);
    state().answerDiscard(true);
    expect(state()).toMatchObject({ clientFilter: OTHER_CLIENT, selectedParcelId: null });
  });

  it.each([OWN_CLIENT, null])('ask nothing when client %o keeps the parcel', (filter) => {
    state().setFormUnsaved('crop', true);
    state().setClientFilter(filter);
    expect(state()).toMatchObject({
      clientFilter: filter,
      selectedParcelId: PARCEL_ID,
      unsavedForms: ['crop'],
      waitingAction: null,
    });
  });

  it('ask before the parcel layer is turned off', () => {
    state().setFormUnsaved('crop', true);

    state().setLayerVisible('parcels', false);
    expect(state().visibleLayers.parcels).toBe(true);
    state().answerDiscard(false);
    expect(state()).toMatchObject({ selectedParcelId: PARCEL_ID, unsavedForms: ['crop'] });
    expect(state().visibleLayers.parcels).toBe(true);

    state().setLayerVisible('parcels', false);
    state().answerDiscard(true);
    expect(state().visibleLayers.parcels).toBe(false);
    expect(state().selectedParcelId).toBeNull();
  });

  it('ask nothing when another layer changes or the parcel layer is turned on', () => {
    state().setFormUnsaved('crop', true);
    state().setLayerVisible('physicalBlocks', false);
    state().setLayerVisible('insurance', true);
    state().setLayerVisible('parcels', true);
    expect(state().visibleLayers).toEqual({
      physicalBlocks: false,
      parcels: true,
      insurance: true,
    });
    expect(state()).toMatchObject({ unsavedForms: ['crop'], waitingAction: null });
  });
});
