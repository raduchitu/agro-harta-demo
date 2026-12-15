import { describe, expect, it } from 'vitest';
import type { Observation } from '@/domain/types';
import {
  checkObservationForm,
  EMPTY_OBSERVATION_FORM,
  isObservationFormChanged,
  listedObservations,
  OBSERVATION_LABELS,
} from '@/features/parcel-details/observationForm';

const observation = (values: Partial<Observation>): Observation => ({
  id: 'observation-1',
  parcelId: 'parcel-016',
  text: 'Observație test',
  recordedOn: '2026-05-20',
  authorUserId: 'user-company',
  labels: [],
  ...values,
});

it('offers the nine labels that the owner fixed', () => {
  expect(OBSERVATION_LABELS).toEqual([
    'teren',
    'răsărire',
    'buruieni',
    'animale sălbatice',
    'exces de apă',
    'boli și dăunători',
    'secetă',
    'grindină',
    'îngheț',
  ]);
});

describe('the list of observations', () => {
  it('has those of the parcel, newest first, and the one added last first on the same day', () => {
    const observations = [
      observation({ id: 'first' }),
      observation({ id: 'older', recordedOn: '2025-12-31' }),
      observation({ id: 'foreign', parcelId: 'parcel-001' }),
      observation({ id: 'newer', recordedOn: '2026-05-21' }),
      observation({ id: 'second' }),
    ];
    const before = [...observations];
    expect(listedObservations(observations, 'parcel-016').map(({ id }) => id)).toEqual([
      'newer',
      'second',
      'first',
      'older',
    ]);
    expect(observations).toEqual(before);
  });
});

describe('the check of the form', () => {
  it('gives the text without spaces around it, and the labels in the order of the list', () => {
    expect(
      checkObservationForm({ text: '  Apă pe\nrânduri \n', labels: ['secetă', 'teren'] }),
    ).toEqual({
      errors: {},
      observation: { text: 'Apă pe\nrânduri', labels: ['teren', 'secetă'] },
    });
  });

  it('accepts a text without labels', () => {
    expect(checkObservationForm({ text: 'Notă', labels: [] })).toEqual({
      errors: {},
      observation: { text: 'Notă', labels: [] },
    });
  });

  it.each(['', '   ', ' \n '])('refuses the text %j, also with a label', (text) => {
    expect(checkObservationForm({ text, labels: ['teren'] })).toEqual({
      errors: { text: 'textMissing' },
      observation: null,
    });
  });
});

describe('unsaved input', () => {
  it('is any typed text or any selected label', () => {
    expect(isObservationFormChanged(EMPTY_OBSERVATION_FORM)).toBe(false);
    expect(isObservationFormChanged({ text: 'x', labels: [] })).toBe(true);
    expect(isObservationFormChanged({ text: '', labels: ['teren'] })).toBe(true);
  });
});
