import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Message } from '@/components/ui/Message';
import type { ParsedShp } from '@/gis/shpImport';
import { boundsOf, IS_DEMO_MAP, MapView, type PolygonLayer, type PolygonStyle } from '@/map';
import { PARCEL_OUTLINE } from '@/map/layers/cropStyle';
import { cellText, warningTexts } from './importPreview';

/** A light fill, so that the satellite image shows whether the parcels are in the right place. */
const PREVIEW_STYLE: PolygonStyle = {
  fill: PARCEL_OUTLINE.stroke,
  fillOpacity: 0.2,
  ...PARCEL_OUTLINE,
};

/** The parcels of a file that is not imported yet, with the warnings about the file. */
export function ParcelPreview({ shp }: { shp: ParsedShp }) {
  const { t } = useTranslation('shpImport');
  return (
    <section aria-label={t('preview')} className="space-y-3">
      <h2 className="text-sm font-semibold text-stone-800">
        {t('previewSummary', { name: shp.fileName, count: shp.parcels.length })}
      </h2>
      {warningTexts(shp, t).map((warning) => (
        <Message key={warning} kind="warning">
          {warning}
        </Message>
      ))}
      <PreviewMap shp={shp} />
      <PreviewTable shp={shp} />
    </section>
  );
}

function PreviewMap({ shp: { parcels } }: { shp: ParsedShp }) {
  const { t } = useTranslation('shpImport');
  const layers = useMemo(
    (): PolygonLayer[] => [
      {
        id: 'parcels',
        // Two parcels of a file can have the same number, so the position is the id.
        features: parcels.map(({ geometry }, index) => ({
          id: String(index),
          geometry,
          style: PREVIEW_STYLE,
        })),
        visible: true,
        interactive: false,
        dashed: false,
        legend: [],
      },
    ],
    [parcels],
  );
  const bounds = useMemo(() => boundsOf(parcels.map(({ geometry }) => geometry)), [parcels]);
  return (
    <div className="relative h-80 overflow-hidden rounded border border-stone-200">
      <MapView baseMap="satellite" layers={layers} bounds={bounds} label={t('mapLabel')} />
      {IS_DEMO_MAP && (
        <span
          className="absolute top-3 left-3 rounded bg-amber-100 px-2 py-1 text-xs font-medium text-amber-900 shadow"
          title={t('demoMapHint')}
        >
          {t('demoMap')}
        </span>
      )}
    </div>
  );
}

function PreviewTable({ shp: { parcels, dateColumns } }: { shp: ParsedShp }) {
  const { t } = useTranslation('shpImport');
  // Every row of a .dbf file has the same columns.
  const columns = Object.keys(parcels[0]?.attributes ?? {});
  return (
    // A file can have many columns and rows: they scroll in here, so the screen keeps its width.
    <div
      role="region"
      aria-label={t('tableLabel')}
      tabIndex={0}
      className="max-h-80 overflow-auto rounded border border-stone-200"
    >
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-stone-100 text-stone-600">
          <tr className="h-7">
            {[t('number'), ...columns].map((name, index) => (
              <th key={index} className="px-2 font-medium whitespace-nowrap">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {parcels.map(({ number, attributes }, index) => (
            <tr key={index} className="h-7 border-b border-stone-100">
              <td className="px-2 font-medium whitespace-nowrap">{number}</td>
              {columns.map((name) => (
                <td key={name} className="px-2 whitespace-nowrap">
                  {cellText(attributes[name], dateColumns.includes(name), t)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
