import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/ui/EmptyState';
import { Page } from '@/components/ui/Page';

/** Written by `npm run data:shp`. */
const SAMPLE_FILES = [
  'demo-ialomita-stereo70.zip',
  'demo-constanta-stereo70.zip',
  'demo-teleorman-fara-prj.zip',
];

// TODO(4.3): upload and preview. TODO(4.4): confirm. TODO(4.5): history.
export function ImportPage() {
  const { t } = useTranslation(['shpImport', 'common']);
  return (
    <Page title={t('title')}>
      <EmptyState
        title={t('emptyTitle')}
        text={t('emptyText')}
        badge={t('common:plannedForPhase', { phase: 4 })}
      >
        <ul className="text-sm">
          {SAMPLE_FILES.map((file) => (
            <li key={file}>
              <a className="text-green-700 underline" href={`/samples/${file}`} download>
                {file}
              </a>
            </li>
          ))}
        </ul>
      </EmptyState>
    </Page>
  );
}
