import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import type { RoIdentifier } from '@/domain/types';
import { useScopedData } from '@/store';
import { checkRoCode } from './roCode';

interface RoIdentifierFormProps {
  /** The RO identifier whose code is corrected, or `undefined` for a first code. */
  corrected: RoIdentifier | undefined;
  /** Gets the corrected code. */
  onSave: (code: string) => void;
  onCancel: () => void;
}

/** Mounted only while its dialog is open. */
export function RoIdentifierForm({ corrected, onSave, onCancel }: RoIdentifierFormProps) {
  const { t } = useTranslation(['clients', 'common']);
  const { roIdentifiers } = useScopedData();
  const [typed, setTyped] = useState(corrected?.code ?? '');
  const [submitted, setSubmitted] = useState(false);

  // The store refuses duplicates among all codes. A save after this check needs no `catch` only
  // because a user who manages clients sees all of them (E04-REQ-43).
  const checked = checkRoCode(
    typed,
    roIdentifiers.filter(({ id }) => id !== corrected?.id),
  );

  return (
    <form
      noValidate
      className="mt-4 space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        if (checked.code !== null) onSave(checked.code);
      }}
    >
      <p className="text-sm text-stone-600">{t('ro.explanation')}</p>
      <TextField
        label={t('ro.code')}
        value={typed}
        onValueChange={setTyped}
        error={submitted && checked.error ? t(`ro.errors.${checked.error}`) : undefined}
      />
      <div className="flex justify-end gap-2 pt-3">
        <Button onClick={onCancel}>{t('common:cancel')}</Button>
        <Button type="submit" variant="primary">
          {t('common:save')}
        </Button>
      </div>
    </form>
  );
}
