import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DateField } from '@/components/ui/DateField';
import { PanelSection } from '@/components/ui/PanelSection';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { TREATMENT_CATEGORIES, type Treatment } from '@/domain/types';
import { formatDate } from '@/lib/format';
import { usePermission, useScopedData, useUi, useUnsavedForm } from '@/store';
import type { ParcelTabProps } from './ParcelPanel';
import {
  checkTreatmentForm,
  EARLIEST_TREATMENT_DATE,
  EMPTY_TREATMENT_FORM,
  isTreatmentFormChanged,
  listedTreatments,
  toTreatmentForm,
  type TreatmentFormValues,
} from './treatmentForm';

/** Chromium accepts a typed year of five digits, which is no `YYYY-MM-DD` date and sorts wrong. */
const LAST_FOUR_DIGIT_DATE = '9999-12-31';

/** Every treatment, and above them one form at a time to add or edit a treatment. */
export function TreatmentsTab({ parcelId }: ParcelTabProps) {
  const { t } = useTranslation(['parcelDetails', 'common']);
  const treatments = listedTreatments(useScopedData().treatments, parcelId);
  const canEdit = usePermission('parcels.editRecords');
  const deleteTreatment = useUi((state) => state.deleteTreatment);
  /** The treatment in the form, `'new'`, or `null` while the form is closed. */
  const [edited, setEdited] = useState<Treatment | 'new' | null>(null);
  /** The treatment in the question before a deletion. */
  const [deleting, setDeleting] = useState<Treatment | null>(null);
  const formOpen = edited !== null;
  const nameAndDate = ({ name, appliedOn }: Treatment) => ({ name, date: formatDate(appliedOn) });

  return (
    <>
      {canEdit && formOpen && (
        <TreatmentForm
          parcelId={parcelId}
          treatment={edited === 'new' ? null : edited}
          onClose={() => {
            setEdited(null);
          }}
        />
      )}
      <PanelSection
        title={t('treatments.title')}
        action={
          canEdit && (
            <Button
              disabled={formOpen}
              onClick={() => {
                setEdited('new');
              }}
            >
              {t('common:add')}
            </Button>
          )
        }
      >
        {treatments.length === 0 ? (
          <p className="text-sm text-stone-500">{t('treatments.none')}</p>
        ) : (
          <ul className="divide-y divide-stone-200 text-sm">
            {treatments.map((treatment) => (
              <li key={treatment.id} className="space-y-2 py-2">
                <div className="break-words">
                  <p className="font-medium">{treatment.name}</p>
                  <p>
                    {t('treatments.categoryAndDate', {
                      category: t(`treatments.category.${treatment.category}`),
                      date: formatDate(treatment.appliedOn),
                    })}
                  </p>
                  <p>{t('treatments.dosage', { dosage: treatment.dosage })}</p>
                  {treatment.notes && (
                    <p className="whitespace-pre-line text-stone-500">{treatment.notes}</p>
                  )}
                </div>
                {canEdit && (
                  <div className="flex justify-end gap-2">
                    <Button
                      disabled={formOpen}
                      aria-label={t('treatments.editLabel', nameAndDate(treatment))}
                      onClick={() => {
                        setEdited(treatment);
                      }}
                    >
                      {t('common:edit')}
                    </Button>
                    <Button
                      disabled={formOpen}
                      aria-label={t('treatments.deleteLabel', nameAndDate(treatment))}
                      onClick={() => {
                        setDeleting(treatment);
                      }}
                    >
                      {t('common:delete')}
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </PanelSection>
      {/* The dialog inherits the wrapping, which a long name without spaces needs. */}
      <div className="break-words">
        <ConfirmDialog
          open={deleting !== null}
          title={t('treatments.deleteTitle')}
          text={deleting ? t('treatments.deleteText', nameAndDate(deleting)) : ''}
          confirmLabel={t('common:delete')}
          onConfirm={() => {
            if (deleting) deleteTreatment(deleting.id);
          }}
          onClose={() => {
            setDeleting(null);
          }}
        />
      </div>
    </>
  );
}

interface TreatmentFormProps extends ParcelTabProps {
  /** `null` for a new treatment. */
  treatment: Treatment | null;
  /** Called after a save and after a cancel. */
  onClose: () => void;
}

/** Mounted only while it is open, so each opening starts with fresh values. */
function TreatmentForm({ parcelId, treatment, onClose }: TreatmentFormProps) {
  const { t } = useTranslation(['parcelDetails', 'common']);
  const saveTreatment = useUi((state) => state.saveTreatment);
  const [start] = useState<TreatmentFormValues>(() =>
    treatment ? toTreatmentForm(treatment) : EMPTY_TREATMENT_FORM,
  );
  const [values, setValues] = useState(start);
  const [submitted, setSubmitted] = useState(false);
  useUnsavedForm('treatment', isTreatmentFormChanged(start, values));

  const checked = checkTreatmentForm(values);
  const errors = submitted ? checked.errors : {};
  const change = (changed: Partial<TreatmentFormValues>) => {
    setValues({ ...values, ...changed });
  };

  return (
    <PanelSection title={treatment ? t('treatments.editTitle') : t('treatments.addTitle')}>
      <form
        noValidate
        className="max-w-sm space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
          if (!checked.treatment) return;
          saveTreatment({ ...checked.treatment, parcelId, ...(treatment && { id: treatment.id }) });
          onClose();
        }}
      >
        <TextField
          // The form opens above the list, which can be scrolled down; the focus shows the form.
          autoFocus
          label={t('treatments.fields.name')}
          value={values.name}
          onValueChange={(name) => {
            change({ name });
          }}
          error={errors.name && t(`treatments.errors.${errors.name}`)}
        />
        <SelectField
          label={t('treatments.fields.category')}
          options={TREATMENT_CATEGORIES.map((category) => ({
            value: category,
            label: t(`treatments.category.${category}`),
          }))}
          value={values.category}
          onValueChange={(category) => {
            change({ category });
          }}
          error={errors.category && t(`treatments.errors.${errors.category}`)}
        />
        <DateField
          label={t('treatments.fields.appliedOn')}
          max={LAST_FOUR_DIGIT_DATE}
          value={values.appliedOn}
          onValueChange={(appliedOn) => {
            change({ appliedOn });
          }}
          error={
            errors.appliedOn &&
            t(`treatments.errors.${errors.appliedOn}`, {
              earliest: formatDate(EARLIEST_TREATMENT_DATE),
            })
          }
        />
        <TextField
          label={t('treatments.fields.dosage')}
          value={values.dosage}
          onValueChange={(dosage) => {
            change({ dosage });
          }}
          error={errors.dosage && t(`treatments.errors.${errors.dosage}`)}
        />
        <TextField
          label={t('treatments.fields.notes')}
          multiline
          value={values.notes}
          onValueChange={(notes) => {
            change({ notes });
          }}
        />
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>{t('common:cancel')}</Button>
          <Button type="submit" variant="primary">
            {t('common:save')}
          </Button>
        </div>
      </form>
    </PanelSection>
  );
}
