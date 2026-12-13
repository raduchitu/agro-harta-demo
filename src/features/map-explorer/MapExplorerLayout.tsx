import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface MapExplorerLayoutProps {
  left: ReactNode;
  map: ReactNode;
  right: ReactNode;
  bottom: ReactNode;
}

// TODO(1.3): collapse and expand each panel.
export function MapExplorerLayout({ left, map, right, bottom }: MapExplorerLayoutProps) {
  const { t } = useTranslation('mapExplorer');
  return (
    <div className="grid h-full grid-cols-[16rem_minmax(0,1fr)_20rem]">
      <aside
        aria-label={t('leftPanel')}
        className="overflow-auto border-r border-stone-200 bg-white"
      >
        {left}
      </aside>
      <div className="grid min-h-0 grid-rows-[minmax(0,1fr)_11rem]">
        {map}
        <section
          aria-label={t('bottomPanel')}
          className="overflow-auto border-t border-stone-200 bg-white"
        >
          {bottom}
        </section>
      </div>
      <aside
        aria-label={t('rightPanel')}
        className="overflow-auto border-l border-stone-200 bg-white"
      >
        {right}
      </aside>
    </div>
  );
}
