/** Labels and order of the observation list, and checks of the observation form, without React. */
import type { Observation } from '@/domain/types';

/** Stored with the observation as they are, so they are data and not texts of the UI. */
export const OBSERVATION_LABELS = [
  'teren',
  'răsărire',
  'buruieni',
  'animale sălbatice',
  'exces de apă',
  'boli și dăunători',
  'secetă',
  'grindină',
  'îngheț',
] as const;

/** Newest date first; of one date, the observation added last first. */
export function listedObservations(
  observations: readonly Observation[],
  parcelId: string,
): Observation[] {
  // The store keeps the order of adding, and the sort keeps the reversed order within one date.
  return observations
    .filter((observation) => observation.parcelId === parcelId)
    .reverse()
    .sort((a, b) => b.recordedOn.localeCompare(a.recordedOn));
}

export interface ObservationFormValues {
  /** As the user typed it. */
  text: string;
  /** In the order of selection. */
  labels: string[];
}

export const EMPTY_OBSERVATION_FORM: ObservationFormValues = { text: '', labels: [] };

/** The form only adds observations, so it always starts empty. */
export function isObservationFormChanged({ text, labels }: ObservationFormValues): boolean {
  return text !== '' || labels.length > 0;
}

/** The keys of the messages under `observations.errors` in the texts. */
export interface ObservationFormErrors {
  text?: 'textMissing';
}

export interface ObservationFormCheck {
  errors: ObservationFormErrors;
  /** `null` while there is an error. */
  observation: Pick<Observation, 'text' | 'labels'> | null;
}

export function checkObservationForm(values: ObservationFormValues): ObservationFormCheck {
  const text = values.text.trim();
  if (!text) return { errors: { text: 'textMissing' }, observation: null };
  const labels = OBSERVATION_LABELS.filter((label) => values.labels.includes(label));
  return { errors: {}, observation: { text, labels } };
}
