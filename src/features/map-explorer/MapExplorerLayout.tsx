import { useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface MapExplorerLayoutProps {
  left: ReactNode;
  map: ReactNode;
  right: ReactNode;
  bottom: ReactNode;
  /** Held by the parent, because a click on the map also opens this panel. */
  rightOpen: boolean;
  onRightOpenChange: (open: boolean) => void;
  /** Held by the parent, because the table scrolls to the selected parcel when it opens. */
  bottomOpen: boolean;
  onBottomOpenChange: (open: boolean) => void;
}

/** The arrow points where the panel's edge will move. */
const BAR_STYLE = {
  left: { bar: 'w-6 border-r', open: 'rotate-180', collapsed: '' },
  right: { bar: 'w-6 border-l', open: '', collapsed: 'rotate-180' },
  bottom: { bar: 'h-6 border-t', open: 'rotate-90', collapsed: '-rotate-90' },
};

interface PanelBarProps {
  side: keyof typeof BAR_STYLE;
  name: string;
  panelId: string;
  open: boolean;
  onToggle: () => void;
}

/** A narrow bar between a panel and the map: one button that collapses and expands the panel. */
function PanelBar({ side, name, panelId, open, onToggle }: PanelBarProps) {
  const { t } = useTranslation('mapExplorer');
  const style = BAR_STYLE[side];
  return (
    <button
      type="button"
      aria-label={t('panelToggle', { name })}
      title={t('panelToggle', { name })}
      aria-expanded={open}
      aria-controls={panelId}
      className={`flex shrink-0 items-center justify-center border-stone-200 bg-stone-100 text-stone-600 hover:bg-stone-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-green-700 ${style.bar}`}
      onClick={onToggle}
    >
      <span aria-hidden className={open ? style.open : style.collapsed}>
        ›
      </span>
    </button>
  );
}

/** The map between three panels. A collapsed panel is hidden, not removed, so it keeps its content. */
export function MapExplorerLayout({
  left,
  map,
  right,
  bottom,
  rightOpen,
  onRightOpenChange,
  bottomOpen,
  onBottomOpenChange,
}: MapExplorerLayoutProps) {
  const { t } = useTranslation('mapExplorer');
  // Local state, so that leaving the screen opens the panel again.
  const [leftOpen, setLeftOpen] = useState(true);
  const id = useId();
  const leftId = `${id}-left`;
  const rightId = `${id}-right`;
  const bottomId = `${id}-bottom`;

  return (
    <div className="flex h-full">
      <aside
        id={leftId}
        aria-label={t('leftPanel')}
        hidden={!leftOpen}
        className="w-64 shrink-0 overflow-auto bg-white"
      >
        {left}
      </aside>
      <PanelBar
        side="left"
        name={t('leftPanel')}
        panelId={leftId}
        open={leftOpen}
        onToggle={() => {
          setLeftOpen(!leftOpen);
        }}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="min-h-0 flex-1">{map}</div>
        <PanelBar
          side="bottom"
          name={t('bottomPanel')}
          panelId={bottomId}
          open={bottomOpen}
          onToggle={() => {
            onBottomOpenChange(!bottomOpen);
          }}
        />
        <section
          id={bottomId}
          aria-label={t('bottomPanel')}
          hidden={!bottomOpen}
          className="h-64 shrink-0 bg-white"
        >
          {bottom}
        </section>
      </div>
      <PanelBar
        side="right"
        name={t('rightPanel')}
        panelId={rightId}
        open={rightOpen}
        onToggle={() => {
          onRightOpenChange(!rightOpen);
        }}
      />
      <aside
        id={rightId}
        aria-label={t('rightPanel')}
        hidden={!rightOpen}
        className="w-80 shrink-0 overflow-auto bg-white"
      >
        {right}
      </aside>
    </div>
  );
}
