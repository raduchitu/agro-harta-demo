import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Message } from '@/components/ui/Message';

/** The element id of the acknowledgment, which gets the focus after a first code. */
export const ACKNOWLEDGMENT_ID = 'import-acknowledgment';

/** Who gets the parcels of the open preview. */
export interface ImportDestination {
  /** `null` while no client is chosen. */
  client: {
    name: string;
    /** The name, and the CNP of a farmer, because two farmers can have the same name. */
    label: string;
    hasCode: boolean;
  } | null;
  /** Another client than the one for which the file was chosen. */
  clientChanged: boolean;
}

interface ImportConfirmationProps {
  destination: ImportDestination;
  /** `undefined` while none is chosen. */
  roCode: string | undefined;
  parcelCount: number;
  /** Every parcel has its location. */
  complete: boolean;
  storageFull: boolean;
  onConfirm: () => void;
}

/**
 * The destination of the import directly above its button. Another client needs an acknowledgment.
 * The parent gives it a key for each RO identifier, so that another destination discards the tick.
 */
export function ImportConfirmation({
  destination: { client, clientChanged },
  roCode,
  parcelCount,
  complete,
  storageFull,
  onConfirm,
}: ImportConfirmationProps) {
  const { t } = useTranslation('shpImport');
  const [acknowledged, setAcknowledged] = useState(false);

  const missingCode = client && !client.hasCode ? 'noCode' : 'noCodeChosen';
  // Plain text: the role "status" is for the warnings of the preview.
  const rows = [
    [t('client'), client?.label ?? t('destination.noClient')],
    [t('roIdentifier'), roCode ?? t(`destination.${missingCode}`)],
    [t('destination.parcels'), String(parcelCount)],
  ];

  return (
    <div className="space-y-3 text-sm text-stone-800">
      {client && roCode !== undefined && clientChanged && (
        <label className="flex max-w-3xl items-start gap-2 rounded border border-amber-300 bg-amber-50 px-3 py-2">
          <input
            id={ACKNOWLEDGMENT_ID}
            type="checkbox"
            className="mt-0.5 shrink-0 accent-green-700"
            checked={acknowledged}
            onChange={(event) => {
              setAcknowledged(event.target.checked);
            }}
          />
          <span className="min-w-0 break-words">
            {t('acknowledgment', { name: client.name, code: roCode })}
          </span>
        </label>
      )}
      <dl className="grid max-w-3xl grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-1">
        {rows.map(([name, value]) => (
          <div key={name} className="contents">
            <dt className="text-stone-500">{name}</dt>
            <dd className="font-medium break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex items-start gap-4">
        <Button
          variant="primary"
          className="shrink-0"
          disabled={roCode === undefined || !complete || (clientChanged && !acknowledged)}
          onClick={onConfirm}
        >
          {t('confirm')}
        </Button>
        {storageFull && <Message kind="error">{t('storageFull')}</Message>}
      </div>
    </div>
  );
}
