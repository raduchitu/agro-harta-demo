import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { formatHectares } from '@/lib/format';
import { coverageStyle } from '@/map/layers/insurance';

/** The green and the red of the coverage map. */
const INSURED_COLOUR = coverageStyle('insured').fill;
const UNINSURED_COLOUR = coverageStyle('uninsured').fill;

const ROW_STYLE = 'grid w-full grid-cols-[12rem_1fr_18rem] items-center gap-3 rounded px-1 py-0.5';

export interface ChartBar {
  /** Unique in the chart. */
  key: string;
  name: string;
  insuredHa: number;
  uninsuredHa: number;
  /** `null` for a bar that sets no filter: it is no button. */
  onChoose: (() => void) | null;
}

function Segment({ areaHa, scaleHa, colour }: { areaHa: number; scaleHa: number; colour: string }) {
  // No segment without hectares, so that an empty part takes no space.
  if (areaHa <= 0) return null;
  return (
    <span
      className="block h-full"
      style={{ width: `${String((areaHa / scaleHa) * 100)}%`, backgroundColor: colour }}
    />
  );
}

/**
 * One bar per item, split into its insured and uninsured hectares, in the colours of the map and
 * with both hectares as text. The longest bar is the largest total. A bar that sets a filter is a
 * button, for the mouse and the keyboard.
 */
export function DistributionChart({ title, bars }: { title: string; bars: ChartBar[] }) {
  const { t } = useTranslation('insurance');
  const titleId = useId();
  const scaleHa = Math.max(...bars.map(({ insuredHa, uninsuredHa }) => insuredHa + uninsuredHa));
  return (
    <section className="min-w-0 space-y-2">
      <h2 id={titleId} className="text-sm font-semibold text-stone-800">
        {title}
      </h2>
      <ul aria-labelledby={titleId} className="space-y-1 text-sm">
        {bars.map(({ key, name, insuredHa, uninsuredHa, onChoose }) => {
          const content = (
            <>
              <span className="break-words text-stone-700">{name}</span>
              <span aria-hidden="true" className="flex h-3 rounded bg-stone-100">
                <Segment areaHa={insuredHa} scaleHa={scaleHa} colour={INSURED_COLOUR} />
                <Segment areaHa={uninsuredHa} scaleHa={scaleHa} colour={UNINSURED_COLOUR} />
              </span>
              <span className="text-right text-stone-800 tabular-nums">
                {t('overview.barValue', {
                  insured: formatHectares(insuredHa),
                  uninsured: formatHectares(uninsuredHa),
                })}
              </span>
            </>
          );
          return (
            <li key={key}>
              {onChoose ? (
                <button
                  type="button"
                  className={`${ROW_STYLE} text-left hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-green-700`}
                  onClick={onChoose}
                >
                  {content}
                </button>
              ) : (
                <div className={ROW_STYLE}>{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
