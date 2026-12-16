import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Message } from '@/components/ui/Message';
import type { RoIdentifier } from '@/domain/types';
import { PATHS } from '@/lib/paths';
import { useUi } from '@/store';

interface ImportResultProps {
  fileName: string;
  count: number;
  /** Of the stored import, which can differ from the one that is chosen now. */
  roIdentifier: RoIdentifier;
}

/** Says what was stored, and opens the new parcels on the map. */
export function ImportResult({ fileName, count, roIdentifier }: ImportResultProps) {
  const { t } = useTranslation('shpImport');
  const setClientFilter = useUi((state) => state.setClientFilter);
  const setLayerVisible = useUi((state) => state.setLayerVisible);
  return (
    <Message kind="success">
      <p>{t('result', { count, name: fileName, code: roIdentifier.code })}</p>
      <Link
        to={PATHS.map}
        className="mt-1 inline-block font-medium text-green-700 underline"
        onClick={() => {
          setClientFilter({ kind: 'roIdentifier', id: roIdentifier.id });
          setLayerVisible('parcels', true);
        }}
      >
        {t('showOnMap')}
      </Link>
    </Message>
  );
}
