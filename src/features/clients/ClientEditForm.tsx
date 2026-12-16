import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Message } from '@/components/ui/Message';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { COUNTIES } from '@/domain/counties';
import { useScopedData } from '@/store';
import {
  checkClientForm,
  toClientForm,
  type ClientDraft,
  type ClientFormValues,
  type EditedClient,
} from './clientForm';

const COUNTY_OPTIONS = COUNTIES.map((county) => ({ value: county, label: county }));

interface ClientEditFormProps {
  edited: EditedClient;
  onSave: (client: ClientDraft) => void;
  onCancel: () => void;
}

/** The client type decides which fields show. Mounted only while its dialog is open. */
export function ClientEditForm({ edited, onSave, onCancel }: ClientEditFormProps) {
  const { t } = useTranslation(['clients', 'common']);
  const scoped = useScopedData();
  const [values, setValues] = useState(() => toClientForm(edited));
  const [submitted, setSubmitted] = useState(false);

  const { type, record } = edited;
  // The store refuses the same duplicates, but among all clients. A save after this check needs no
  // `catch` only because a user who manages clients sees all of them (E04-REQ-43).
  const checked = checkClientForm(type, record?.id, values, scoped);
  const errors = submitted ? checked.errors : {};
  const change = (changed: Partial<ClientFormValues>) => {
    setValues({ ...values, ...changed });
  };

  return (
    <form
      noValidate
      className="mt-4 space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        if (checked.client) onSave(checked.client);
      }}
    >
      {type === 'farmer' && <Message kind="warning">{t('form.personalData')}</Message>}
      <TextField
        label={t('form.fields.name')}
        value={values.name}
        onValueChange={(name) => {
          change({ name });
        }}
        error={errors.name && t(`form.errors.${errors.name}`)}
      />
      {type === 'company' && (
        <TextField
          label={t('form.fields.taxId')}
          value={values.taxId}
          onValueChange={(taxId) => {
            change({ taxId });
          }}
          error={errors.taxId && t(`form.errors.${errors.taxId}`)}
        />
      )}
      {type === 'farmer' && (
        <TextField
          label={t('form.fields.cnp')}
          value={values.cnp}
          onValueChange={(cnp) => {
            change({ cnp });
          }}
          error={errors.cnp && t(`form.errors.${errors.cnp}`)}
        />
      )}
      {type !== 'holding' && (
        <SelectField
          label={t('form.fields.county')}
          options={COUNTY_OPTIONS}
          value={values.county}
          onValueChange={(county) => {
            change({ county });
          }}
          error={errors.county && t(`form.errors.${errors.county}`)}
        />
      )}
      {type === 'company' && (
        <SelectField
          label={t('form.fields.holding')}
          options={scoped.holdings.map(({ id, name }) => ({ value: id, label: name }))}
          emptyLabel={t('form.noHolding')}
          value={values.holdingId}
          onValueChange={(holdingId) => {
            change({ holdingId });
          }}
        />
      )}
      <div className="flex justify-end gap-2 pt-3">
        <Button onClick={onCancel}>{t('common:cancel')}</Button>
        <Button type="submit" variant="primary">
          {t('common:save')}
        </Button>
      </div>
    </form>
  );
}
