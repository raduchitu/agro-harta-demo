import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Message } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';
import { SelectField } from '@/components/ui/SelectField';
import type { OwnerRef, RoIdentifier } from '@/domain/types';
import { parseShpZip, ShpImportError, type ParsedShp, type ShpImportReason } from '@/gis/shpImport';
import { useCurrentUser, usePermission, usePhysicalBlocks, useScopedData } from '@/store';
import { FILE_BUTTON_ID, FileDrop } from './FileDrop';
import { ACKNOWLEDGMENT_ID } from './ImportConfirmation';
import { ImportHistory } from './ImportHistory';
import { ImportResult } from './ImportResult';
import { NewRoIdentifier, type FileCode } from './NewRoIdentifier';
import { ParcelPreview } from './ParcelPreview';
import { roCodesIn } from './previewParcels';

/** Written by `npm run data:shp`. */
const SAMPLE_FILES = [
  'demo-ialomita-stereo70.zip',
  'demo-constanta-stereo70.zip',
  'demo-teleorman-fara-prj.zip',
  'demo-braila-apia.zip',
];

/** Counts the account switches and the data resets while the screen is open. */
function useDataSession(): number {
  const userId = useCurrentUser().id;
  // Only a reset replaces this table, and the store gives no other signal for a reset.
  const blocks = usePhysicalBlocks();
  const [session, setSession] = useState({ userId, blocks, number: 0 });
  if (session.userId !== userId || session.blocks !== blocks) {
    setSession({ userId, blocks, number: session.number + 1 });
  }
  return session.number;
}

export function ImportPage() {
  const { t } = useTranslation('shpImport');
  const session = useDataSession();
  return (
    <Page title={t('title')}>
      {/* A new form drops the chosen client, the preview and a file that is still being read. */}
      <ImportForm key={session} />
      <ImportHistory />
    </Page>
  );
}

type FileState =
  | { step: 'none' }
  | { step: 'reading'; fileName: string }
  | { step: 'failed'; problem: ShpImportReason | 'severalFiles' }
  /** `clientId` is the client for which the file was chosen. */
  | { step: 'ready'; shp: ParsedShp; clientId: string }
  | { step: 'imported'; fileName: string; count: number; roIdentifier: RoIdentifier };

function ImportForm() {
  const { t } = useTranslation('shpImport');
  const { companies, farmers, roIdentifiers } = useScopedData();
  const canManageClients = usePermission('clients.manage');
  const [clientId, setClientId] = useState('');
  /** Only for a client with several codes from earlier data. */
  const [chosenRoId, setChosenRoId] = useState('');
  const [file, setFile] = useState<FileState>({ step: 'none' });
  /** A first code was stored, and its field went away with the focus. */
  const focusPending = useRef(false);

  // Ids have a type prefix, so a company and a farmer never have the same one.
  const clients: { owner: OwnerRef; name: string; label: string }[] = [
    ...companies.map(({ id, name }) => ({
      owner: { kind: 'company' as const, id },
      name,
      label: name,
    })),
    // Two farmers can have the same name.
    ...farmers.map(({ id, name, cnp }) => ({
      owner: { kind: 'farmer' as const, id },
      name,
      label: t('farmer', { name, cnp }),
    })),
  ];
  const client = clients.find(({ owner }) => owner.id === clientId);
  const clientRos = roIdentifiers.filter(({ owner }) => owner.id === clientId);
  // The only code of a client is chosen without a click.
  const roIdentifier =
    clientRos.length === 1 ? clientRos[0] : clientRos.find(({ id }) => id === chosenRoId);
  const hasSeveralCodes = clientRos.length > 1;
  const hasNoCode = client !== undefined && clientRos.length === 0;
  const canAddCode = canManageClients && hasNoCode;
  const canOpenFile = roIdentifier !== undefined || canAddCode;
  const chooseClient = canManageClients ? 'chooseClientFirst' : 'chooseFirst';
  const missingChoice = hasSeveralCodes ? 'chooseCodeFirst' : chooseClient;

  /** The code of the open file, also when the file was opened for another client. */
  const findFileCode = (): FileCode | null => {
    if (file.step !== 'ready') return null;
    const [code, ...others] = roCodesIn(file.shp.parcels);
    if (code === undefined || others.length > 0) return null;
    // Who manages clients has access to all of them, so no owner is missing here.
    const holder = roIdentifiers.find((ro) => ro.code === code)?.owner;
    const label = clients.find(({ owner }) => owner.id === holder?.id)?.label;
    return { code, clientLabel: label ?? null };
  };

  // After every render, because the file button and the acknowledgment can take the focus only once
  // no file is read.
  useEffect(() => {
    if (!focusPending.current || file.step === 'reading') return;
    focusPending.current = false;
    // The user has moved on to another control.
    if (document.activeElement !== document.body) return;
    const target =
      document.getElementById(ACKNOWLEDGMENT_ID) ?? document.getElementById(FILE_BUTTON_ID);
    target?.focus();
  });

  const readFiles = async ([chosen, ...others]: File[]): Promise<void> => {
    if (!chosen) return;
    if (others.length > 0) {
      setFile({ step: 'failed', problem: 'severalFiles' });
      return;
    }
    setFile({ step: 'reading', fileName: chosen.name });
    try {
      const shp = await parseShpZip(chosen);
      // The client of this render, also when another one was chosen during the reading.
      setFile({ step: 'ready', shp, clientId });
    } catch (error) {
      if (!(error instanceof ShpImportError)) throw error;
      setFile({ step: 'failed', problem: error.reason });
    }
  };

  return (
    <div className="space-y-4 p-4">
      <div className="grid max-w-3xl grid-cols-2 gap-4">
        <SelectField
          label={t('client')}
          value={clientId}
          options={clients.map(({ owner, label }) => ({ value: owner.id, label }))}
          onValueChange={(id) => {
            setClientId(id);
            setChosenRoId('');
          }}
        />
        {hasSeveralCodes && (
          <SelectField
            label={t('roIdentifier')}
            value={chosenRoId}
            options={clientRos.map(({ id, code }) => ({ value: id, label: code }))}
            onValueChange={setChosenRoId}
          />
        )}
        {!hasSeveralCodes && roIdentifier && (
          // The same lines as a field.
          <dl className="space-y-1 text-sm text-stone-800">
            <dt className="font-medium text-stone-700">{t('roIdentifier')}</dt>
            <dd className="py-1.5">{roIdentifier.code}</dd>
          </dl>
        )}
      </div>
      {hasNoCode && (
        <Message kind="info">
          {t(canManageClients ? 'noRoIdentifierManage' : 'noRoIdentifier')}
        </Message>
      )}
      {canAddCode && (
        // Keyed, so that another client gets a field without the typed text and its message.
        <NewRoIdentifier
          key={clientId}
          owner={client.owner}
          fileCode={findFileCode()}
          onAdded={() => {
            focusPending.current = true;
          }}
        />
      )}
      <FileDrop
        disabled={!canOpenFile || file.step === 'reading'}
        hint={t(canOpenFile ? 'dropHint' : missingChoice)}
        onFiles={(files) => void readFiles(files)}
      />
      <p className="flex flex-wrap gap-x-4 text-sm text-stone-600">
        {t('samples')}
        {SAMPLE_FILES.map((name) => (
          <a key={name} className="text-green-700 underline" href={`/samples/${name}`} download>
            {name}
          </a>
        ))}
      </p>
      {file.step === 'reading' && (
        <Message kind="info">
          {t('reading', { name: file.fileName })}
          <progress aria-label={t('reading', { name: file.fileName })} className="mt-2 block" />
        </Message>
      )}
      {file.step === 'failed' && <Message kind="error">{t(`problems.${file.problem}`)}</Message>}
      {file.step === 'ready' && (
        <ParcelPreview
          shp={file.shp}
          roIdentifier={roIdentifier}
          destination={{
            client: client
              ? { name: client.name, label: client.label, hasCode: clientRos.length > 0 }
              : null,
            clientChanged: clientId !== file.clientId,
          }}
          onImported={(importedFor) => {
            const { fileName, parcels } = file.shp;
            setFile({
              step: 'imported',
              fileName,
              count: parcels.length,
              roIdentifier: importedFor,
            });
          }}
        />
      )}
      {file.step === 'imported' && (
        <ImportResult
          fileName={file.fileName}
          count={file.count}
          roIdentifier={file.roIdentifier}
        />
      )}
    </div>
  );
}
