import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Message } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';
import { SelectField } from '@/components/ui/SelectField';
import { parseShpZip, ShpImportError, type ParsedShp, type ShpImportReason } from '@/gis/shpImport';
import { useCurrentUser, usePhysicalBlocks, useScopedData } from '@/store';
import { FileDrop } from './FileDrop';
import { ParcelPreview } from './ParcelPreview';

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

// TODO(4.4): confirm. TODO(4.5): history.
export function ImportPage() {
  const { t } = useTranslation('shpImport');
  const session = useDataSession();
  return (
    <Page title={t('title')}>
      {/* A new form drops the chosen client, the preview and a file that is still being read. */}
      <ImportForm key={session} />
    </Page>
  );
}

type FileState =
  | { step: 'none' }
  | { step: 'reading'; fileName: string }
  | { step: 'failed'; problem: ShpImportReason | 'severalFiles' }
  | { step: 'ready'; shp: ParsedShp };

function ImportForm() {
  const { t } = useTranslation('shpImport');
  const { companies, farmers, roIdentifiers } = useScopedData();
  const [clientId, setClientId] = useState('');
  const [roIdentifierId, setRoIdentifierId] = useState('');
  const [file, setFile] = useState<FileState>({ step: 'none' });

  // Ids have a type prefix, so a company and a farmer never have the same one.
  const clients = [
    ...companies.map(({ id, name }) => ({ value: id, label: name })),
    // Two farmers can have the same name.
    ...farmers.map(({ id, name, cnp }) => ({ value: id, label: t('farmer', { name, cnp }) })),
  ];
  const clientRoIdentifiers = roIdentifiers
    .filter(({ owner }) => owner.id === clientId)
    .map(({ id, code }) => ({ value: id, label: code }));
  const hasNoRoIdentifier = clientId !== '' && clientRoIdentifiers.length === 0;

  const readFiles = async ([chosen, ...others]: File[]): Promise<void> => {
    if (!chosen) return;
    if (others.length > 0) {
      setFile({ step: 'failed', problem: 'severalFiles' });
      return;
    }
    setFile({ step: 'reading', fileName: chosen.name });
    try {
      setFile({ step: 'ready', shp: await parseShpZip(chosen) });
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
          options={clients}
          onValueChange={(id) => {
            setClientId(id);
            setRoIdentifierId('');
          }}
        />
        <SelectField
          label={t('roIdentifier')}
          value={roIdentifierId}
          options={clientRoIdentifiers}
          disabled={clientRoIdentifiers.length === 0}
          onValueChange={setRoIdentifierId}
        />
      </div>
      {hasNoRoIdentifier && <Message kind="info">{t('noRoIdentifier')}</Message>}
      <FileDrop
        disabled={roIdentifierId === '' || file.step === 'reading'}
        hint={roIdentifierId === '' ? t('chooseFirst') : t('dropHint')}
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
          roIdentifier={roIdentifiers.find(({ id }) => id === roIdentifierId)}
        />
      )}
    </div>
  );
}
