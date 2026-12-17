import type { FlatNamespace } from 'i18next';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { effectiveGeometry } from '@/domain/parcel';
import {
  boundsOf,
  insuranceLayer,
  legendEntries,
  MapView,
  useIsDemoMap,
  type MapAdapter,
  type PolygonLayer,
} from '@/map';
import { useScopedData } from '@/store';
import type { InsuranceRow } from './insuranceFigures';

// Dark, like the legend of the map screen: the parcel outline shows on it.
const SAMPLE_BACKGROUND = 'bg-stone-700';
const SAMPLE_WIDTH = 28;
const SAMPLE_HEIGHT = 18;

interface CoverageMapProps {
  rows: InsuranceRow[];
  /** Called for a click on a parcel. */
  onOpen: (parcelId: string) => void;
}

/**
 * The parcels of the table in their coverage colours, on satellite only (E05-REQ-24). The map fits
 * them again for each new array of rows, so after every filter change.
 */
export function CoverageMap({ rows, onOpen }: CoverageMapProps) {
  const { t } = useTranslation<FlatNamespace[]>();
  const { parcels } = useScopedData();
  const [adapter, setAdapter] = useState<MapAdapter | null>(null);
  const isDemoMap = useIsDemoMap();

  const rowParcels = useMemo(() => {
    const rowIds = new Set(rows.map(({ id }) => id));
    return parcels.filter(({ id }) => rowIds.has(id));
  }, [rows, parcels]);
  const layers = useMemo((): PolygonLayer[] => {
    // From the rows, like the status column of the table, so the two cannot disagree.
    const statuses = new Map(rows.map(({ id, status }) => [id, status]));
    return [insuranceLayer(rowParcels, ({ id }) => statuses.get(id) ?? 'uninsured', true)];
  }, [rows, rowParcels]);
  const bounds = useMemo(() => boundsOf(rowParcels.map(effectiveGeometry)), [rowParcels]);

  useEffect(
    () =>
      adapter?.onClick((click) => {
        // A click on empty land changes nothing.
        if (click?.layerId === 'insurance') onOpen(click.featureId);
      }),
    [adapter, onOpen],
  );

  return (
    <div className="flex flex-wrap items-start gap-3">
      <div className="relative h-96 min-w-80 flex-1 overflow-hidden rounded border border-stone-200">
        <MapView
          baseMap="satellite"
          layers={layers}
          bounds={bounds}
          fitTrigger={rows}
          label={t('insurance:overview.map')}
          onReady={setAdapter}
        />
        {isDemoMap && (
          <span
            className="absolute top-3 left-3 rounded bg-amber-100 px-2 py-1 text-xs font-medium text-amber-900 shadow"
            title={t('insurance:overview.demoMapHint')}
          >
            {t('insurance:overview.demoMap')}
          </span>
        )}
      </div>
      {/* Beside the map, so that it covers no parcel. */}
      <section
        aria-label={t('insurance:overview.legend')}
        className="rounded border border-stone-200 px-2 py-1.5 text-xs text-stone-700"
      >
        <h2 className="mb-1 font-semibold">{t('insurance:overview.legend')}</h2>
        <ul className="space-y-1">
          {legendEntries(layers).map(({ label, style }) => (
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
                />
              </svg>
              {t(label)}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
