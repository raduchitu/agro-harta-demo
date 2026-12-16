import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import type { OwnerRef } from '@/domain/types';
import { RefusedError } from '@/lib/errors';
import { useUi } from '@/store';
import { isRoCode } from './previewParcels';

interface NewRoIdentifierProps {
  /** The client that gets the code. */
  owner: OwnerRef;
  /** Called after the code is stored. */
  onAdded: (roIdentifierId: string) => void;
}

/** Adds an RO identifier to the chosen client at once, before any import. */
export function NewRoIdentifier({ owner, onAdded }: NewRoIdentifierProps) {
  const { t } = useTranslation('shpImport');
  const addRoIdentifier = useUi((state) => state.addRoIdentifier);
  const [typed, setTyped] = useState('');
  const [problem, setProblem] = useState<'invalid' | 'duplicate' | null>(null);

  const save = () => {
    if (!isRoCode(typed)) {
      setProblem('invalid');
      return;
    }
    let id: string;
    try {
      id = addRoIdentifier({ code: typed, owner });
    } catch (error) {
      if (!(error instanceof RefusedError) || error.reason !== 'duplicate') throw error;
      setProblem(error.reason);
      return;
    }
    setTyped('');
    onAdded(id);
  };

  return (
    <form
      noValidate
      className="flex max-w-3xl items-start gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <div className="w-72">
        <TextField
          label={t('newRoIdentifier.code')}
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
    </form>
  );
}
