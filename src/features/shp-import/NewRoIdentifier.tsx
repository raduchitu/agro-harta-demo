import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Message } from '@/components/ui/Message';
import { TextField } from '@/components/ui/TextField';
import type { OwnerRef } from '@/domain/types';
import { RefusedError } from '@/lib/errors';
import { useUi } from '@/store';

/** The only valid code of the open file. */
export interface FileCode {
  code: string;
  /** The client that already has this code, or `null` for a new code. */
  clientLabel: string | null;
}

interface NewRoIdentifierProps {
  /** A client without a code. */
  owner: OwnerRef;
  /** `null` without an open file, or when it has no valid code or several. */
  fileCode: FileCode | null;
  /** Called after the code is stored. This form then goes away, because a client has one code. */
  onAdded: () => void;
}

/**
 * Adds the first code of the chosen client at once, before any import. A new code of the open file
 * fills the field until the user types, and is stored only with the button.
 */
export function NewRoIdentifier({ owner, fileCode, onAdded }: NewRoIdentifierProps) {
  const { t } = useTranslation('shpImport');
  const addRoIdentifier = useUi((state) => state.addRoIdentifier);
  const proposedCode = fileCode?.clientLabel === null ? fileCode.code : null;
  /** `null` until the user types. */
  const [typed, setTyped] = useState<string | null>(null);
  const [problem, setProblem] = useState<'invalidRoCode' | 'duplicate' | null>(null);
  const [lastProposedCode, setLastProposedCode] = useState(proposedCode);
  // It also changes while the next file is read. A cleared field is then untouched again.
  if (lastProposedCode !== proposedCode) {
    setLastProposedCode(proposedCode);
    if (!typed) {
      setTyped(null);
      setProblem(null);
    }
  }
  const code = typed ?? proposedCode ?? '';

  const save = () => {
    try {
      addRoIdentifier({ code, owner });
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
            value={code}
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
      {typed === null && proposedCode !== null && (
        <Message kind="info">{t('newRoIdentifier.fromFile')}</Message>
      )}
      {fileCode && fileCode.clientLabel !== null && (
        <Message kind="warning">
          <span className="break-words">
            {t('newRoIdentifier.foreignCode', { code: fileCode.code, name: fileCode.clientLabel })}
          </span>
        </Message>
      )}
    </form>
  );
}
