import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import type { OwnerRef } from '@/domain/types';
import { RefusedError } from '@/lib/errors';
import { useUi } from '@/store';

interface NewRoIdentifierProps {
  /** A client without a code. */
  owner: OwnerRef;
  /** Called after the code is stored. This form then goes away, because a client has one code. */
  onAdded: () => void;
}

/** Adds the first code of the chosen client at once, before any import. */
export function NewRoIdentifier({ owner, onAdded }: NewRoIdentifierProps) {
  const { t } = useTranslation('shpImport');
  const addRoIdentifier = useUi((state) => state.addRoIdentifier);
  const [typed, setTyped] = useState('');
  const [problem, setProblem] = useState<'invalidRoCode' | 'duplicate' | null>(null);

  const save = () => {
    try {
      addRoIdentifier({ code: typed, owner });
    } catch (error) {
      if (!(error instanceof RefusedError)) throw error;
      const { reason } = error;
      if (reason !== 'invalidRoCode' && reason !== 'duplicate') throw error;
      setProblem(reason);
      return;
    }
    onAdded();
  };

  return (
    <form
      noValidate
      className="max-w-3xl space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <p className="text-sm text-stone-600">{t('newRoIdentifier.explanation')}</p>
      <div className="flex items-start gap-4">
        <div className="w-72">
          <TextField
            label={t('roIdentifier')}
            value={typed}
            onValueChange={(text) => {
              setTyped(text);
              setProblem(null);
            }}
            error={problem ? t(`newRoIdentifier.errors.${problem}`) : undefined}
          />
        </div>
        {/* The margin is the height of the label, so that the button stands beside the field. */}
        <Button type="submit" className="mt-6">
          {t('newRoIdentifier.add')}
        </Button>
      </div>
    </form>
  );
}
