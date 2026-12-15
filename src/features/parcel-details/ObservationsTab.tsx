import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { PanelSection } from '@/components/ui/PanelSection';
import { TextField } from '@/components/ui/TextField';
import { formatDate, NO_VALUE } from '@/lib/format';
import { useDemoUsers, usePermission, useScopedData, useUi, useUnsavedForm } from '@/store';
import {
  checkObservationForm,
  EMPTY_OBSERVATION_FORM,
  isObservationFormChanged,
  listedObservations,
  OBSERVATION_LABELS,
} from './observationForm';
import type { ParcelTabProps } from './ParcelPanel';

/** Every observation, and above them the form to add one. */
export function ObservationsTab({ parcelId }: ParcelTabProps) {
  const { t } = useTranslation(['parcelDetails', 'common']);
  const observations = listedObservations(useScopedData().observations, parcelId);
  const users = useDemoUsers();
  const canEdit = usePermission('parcels.editRecords');
  const [formOpen, setFormOpen] = useState(false);

  return (
    <>
      {canEdit && formOpen && (
        <ObservationForm
          parcelId={parcelId}
          onClose={() => {
            setFormOpen(false);
          }}
        />
      )}
      <PanelSection
        title={t('observations.title')}
        action={
          canEdit && (
            <Button
              disabled={formOpen}
              onClick={() => {
                setFormOpen(true);
              }}
            >
              {t('common:add')}
            </Button>
          )
        }
      >
        {observations.length === 0 ? (
          <p className="text-sm text-stone-500">{t('observations.none')}</p>
        ) : (
          <ul className="divide-y divide-stone-200 text-sm">
            {observations.map(({ id, text, recordedOn, authorUserId, labels }) => (
              <li key={id} className="py-2 break-words">
                <p className="whitespace-pre-line">{text}</p>
                <p className="text-stone-500">
                  {t('observations.dateAndAuthor', {
                    date: formatDate(recordedOn),
                    author: users.find((user) => user.id === authorUserId)?.name ?? NO_VALUE,
                  })}
                </p>
                {labels.length > 0 && (
                  <p className="text-stone-500">
                    {t('observations.labels', { labels: labels.join(', ') })}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </PanelSection>
    </>
  );
}

interface ObservationFormProps extends ParcelTabProps {
  /** Called after a save and after a cancel. */
  onClose: () => void;
}

/** Mounted only while it is open, so each opening starts empty. */
function ObservationForm({ parcelId, onClose }: ObservationFormProps) {
  const { t } = useTranslation(['parcelDetails', 'common']);
  const addObservation = useUi((state) => state.addObservation);
  const [values, setValues] = useState(EMPTY_OBSERVATION_FORM);
  const [submitted, setSubmitted] = useState(false);
  useUnsavedForm('observation', isObservationFormChanged(values));

  const checked = checkObservationForm(values);
  const errors = submitted ? checked.errors : {};

  return (
    <PanelSection title={t('observations.addTitle')}>
      <form
        noValidate
        className="max-w-sm space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
          if (!checked.observation) return;
          addObservation({ ...checked.observation, parcelId });
          onClose();
        }}
      >
        <TextField
          // The form opens above the list, which can be scrolled down; the focus shows the form.
          autoFocus
          label={t('observations.fields.text')}
          multiline
          value={values.text}
          onValueChange={(text) => {
            setValues({ ...values, text });
          }}
          error={errors.text && t(`observations.errors.${errors.text}`)}
        />
        <fieldset className="text-sm">
          <legend className="font-medium text-stone-700">{t('observations.fields.labels')}</legend>
          <div className="grid grid-cols-2 gap-x-2">
            {OBSERVATION_LABELS.map((label) => (
              <label key={label} className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  className="accent-green-700"
                  checked={values.labels.includes(label)}
                  onChange={(event) => {
                    setValues({
                      ...values,
                      labels: event.target.checked
                        ? [...values.labels, label]
                        : values.labels.filter((selected) => selected !== label),
                    });
                  }}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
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
