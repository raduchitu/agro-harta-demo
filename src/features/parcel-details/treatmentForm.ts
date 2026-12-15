/** Order of the treatment list and checks of the treatment form, without React. */
import type { IsoDate, Treatment, TreatmentCategory } from '@/domain/types';

export const EARLIEST_TREATMENT_DATE: IsoDate = '2000-01-01';

/** Newest date first; of one date, the treatment added last first. */
export function listedTreatments(treatments: readonly Treatment[], parcelId: string): Treatment[] {
  // The store keeps the order of adding, and the sort keeps the reversed order within one date.
  return treatments
    .filter((treatment) => treatment.parcelId === parcelId)
    .reverse()
    .sort((a, b) => b.appliedOn.localeCompare(a.appliedOn));
}

/** The fields hold text, as the user typed it. `''` is an empty field. */
export interface TreatmentFormValues {
  name: string;
  category: TreatmentCategory | '';
  appliedOn: IsoDate;
  dosage: string;
  notes: string;
}

export const EMPTY_TREATMENT_FORM: TreatmentFormValues = {
  name: '',
  category: '',
  appliedOn: '',
  dosage: '',
  notes: '',
};

export function toTreatmentForm(treatment: Treatment): TreatmentFormValues {
  return {
    name: treatment.name,
    category: treatment.category,
    appliedOn: treatment.appliedOn,
    dosage: treatment.dosage,
    notes: treatment.notes,
  };
}

export function isTreatmentFormChanged(
  start: TreatmentFormValues,
  values: TreatmentFormValues,
): boolean {
  return (
    values.name !== start.name ||
    values.category !== start.category ||
    values.appliedOn !== start.appliedOn ||
    values.dosage !== start.dosage ||
    values.notes !== start.notes
  );
}

/** The keys of the messages under `treatments.errors` in the texts. */
export interface TreatmentFormErrors {
  name?: 'nameMissing';
  category?: 'categoryMissing';
  appliedOn?: 'dateMissing' | 'dateTooEarly';
  dosage?: 'dosageMissing';
}

export interface TreatmentFormCheck {
  errors: TreatmentFormErrors;
  /** `null` while there is an error. */
  treatment: Omit<Treatment, 'id' | 'parcelId'> | null;
}

export function checkTreatmentForm(values: TreatmentFormValues): TreatmentFormCheck {
  const { category, appliedOn } = values;
  const name = values.name.trim();
  const dosage = values.dosage.trim();
  const errors: TreatmentFormErrors = {};
  if (!name) errors.name = 'nameMissing';
  if (!category) errors.category = 'categoryMissing';
  if (!appliedOn) errors.appliedOn = 'dateMissing';
  // ISO dates compare as text.
  else if (appliedOn < EARLIEST_TREATMENT_DATE) errors.appliedOn = 'dateTooEarly';
  if (!dosage) errors.dosage = 'dosageMissing';

  if (!category || Object.keys(errors).length > 0) return { errors, treatment: null };
  return { errors, treatment: { name, category, appliedOn, dosage, notes: values.notes.trim() } };
}
