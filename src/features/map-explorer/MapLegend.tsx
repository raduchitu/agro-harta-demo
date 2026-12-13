import type { FlatNamespace } from 'i18next';
import { useTranslation } from 'react-i18next';
import { DASH_PATTERN, legendEntries, type PolygonLayer } from '@/map';

// Dark, like the plain map background: the yellow block outline disappears on white.
const SAMPLE_BACKGROUND = 'bg-stone-700';
const SAMPLE_WIDTH = 28;
const SAMPLE_HEIGHT = 18;

/** Explains the style of each visible layer. Each layer brings its own entries. */
export function MapLegend({ layers }: { layers: PolygonLayer[] }) {
  const { t } = useTranslation<FlatNamespace[]>();
  const entries = legendEntries(layers);
  if (entries.length === 0) return null;
  return (
    <section
      aria-label={t('mapExplorer:legendTitle')}
      className="rounded bg-white px-2 py-1.5 text-xs text-stone-700 shadow"
    >
      <h2 className="mb-1 font-semibold">{t('mapExplorer:legendTitle')}</h2>
      <ul className="space-y-1">
        {entries.map(({ label, style, dashed }) => (
          <li key={label} className="flex items-center gap-2">
            <svg
              aria-hidden
              width={SAMPLE_WIDTH}
              height={SAMPLE_HEIGHT}
              className={`shrink-0 rounded-sm ${SAMPLE_BACKGROUND}`}
            >
              <rect
                x={style.strokeWidth}
                y={style.strokeWidth}
                width={SAMPLE_WIDTH - 2 * style.strokeWidth}
                height={SAMPLE_HEIGHT - 2 * style.strokeWidth}
                fill={style.fill}
                fillOpacity={style.fillOpacity}
                stroke={style.stroke}
                strokeWidth={style.strokeWidth}
                strokeDasharray={
                  dashed
                    ? DASH_PATTERN.map((length) => length * style.strokeWidth).join(' ')
                    : undefined
                }
              />
            </svg>
            {t(label)}
          </li>
        ))}
      </ul>
    </section>
  );
}
