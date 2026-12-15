import { describe, expect, it } from 'vitest';
import type { Treatment } from '@/domain/types';
import {
  checkTreatmentForm,
  EMPTY_TREATMENT_FORM,
  isTreatmentFormChanged,
  listedTreatments,
  toTreatmentForm,
  type TreatmentFormErrors,
  type TreatmentFormValues,
} from '@/features/parcel-details/treatmentForm';

const VALID: TreatmentFormValues = {
  name: 'Fungicid test',
  category: 'fungicide',
  appliedOn: '2026-05-20',
  dosage: '0,8 l/ha',
  notes: '',
};
const check = (values: Partial<TreatmentFormValues>) => checkTreatmentForm({ ...VALID, ...values });

const treatment = (values: Partial<Treatment>): Treatment => ({
  id: 'treatment-1',
  parcelId: 'parcel-016',
  name: 'Fungicid test',
  category: 'fungicide',
  appliedOn: '2026-05-20',
  dosage: '0,8 l/ha',
  notes: '',
  ...values,
});

describe('the list of treatments', () => {
  it('has those of the parcel, newest first, and the one added last first on the same day', () => {
    const treatments = [
      treatment({ id: 'first' }),
      treatment({ id: 'older', appliedOn: '2025-12-31' }),
      treatment({ id: 'foreign', parcelId: 'parcel-001' }),
      treatment({ id: 'newer', appliedOn: '2026-05-21' }),
      treatment({ id: 'second' }),
    ];
    const before = [...treatments];
    expect(listedTreatments(treatments, 'parcel-016').map(({ id }) => id)).toEqual([
      'newer',
      'second',
      'first',
      'older',
    ]);
    expect(treatments).toEqual(before);
  });
});

describe('a valid treatment form', () => {
  it('gives the values of the record, without spaces around the text', () => {
    expect(
      check({ name: ' Fungicid test ', dosage: ' 0,8 l/ha ', notes: '  Dimineața \n' }),
    ).toEqual({
      errors: {},
      treatment: {
        name: 'Fungicid test',
        category: 'fungicide',
        appliedOn: '2026-05-20',
        dosage: '0,8 l/ha',
        notes: 'Dimineața',
      },
    });
  });

  it('comes from a saved treatment', () => {
    const values = toTreatmentForm(treatment({ notes: 'Dimineața' }));
    expect(values).toEqual({ ...VALID, notes: 'Dimineața' });
    expect(check(values).errors).toEqual({});
  });

  it.each(['2000-01-01', '2099-12-31'])('can have the date %s', (appliedOn) => {
    expect(check({ appliedOn }).treatment?.appliedOn).toBe(appliedOn);
  });
});

describe('an invalid treatment form', () => {
  it.each<[string, Partial<TreatmentFormValues>, TreatmentFormErrors]>([
    [
      'all values missing',
      EMPTY_TREATMENT_FORM,
      {
        name: 'nameMissing',
        category: 'categoryMissing',
        appliedOn: 'dateMissing',
        dosage: 'dosageMissing',
      },
    ],
    ['spaces only', { name: ' ', dosage: ' ' }, { name: 'nameMissing', dosage: 'dosageMissing' }],
    ['the last day of 1999', { appliedOn: '1999-12-31' }, { appliedOn: 'dateTooEarly' }],
    ['a two-digit year', { appliedOn: '0026-12-15' }, { appliedOn: 'dateTooEarly' }],
  ])('with %s names the field and gives no treatment', (_case, values, errors) => {
    expect(check(values)).toEqual({ errors, treatment: null });
  });
});

describe('unsaved input', () => {
  it('is any difference from the starting values', () => {
    expect(isTreatmentFormChanged(VALID, { ...VALID })).toBe(false);
    const changes: Partial<TreatmentFormValues>[] = [
      { name: 'x' },
      { category: 'other' },
      { appliedOn: '2026-05-21' },
      { dosage: 'x' },
      { notes: 'x' },
    ];
    for (const change of changes) {
      expect(isTreatmentFormChanged(VALID, { ...VALID, ...change })).toBe(true);
    }
  });
});
