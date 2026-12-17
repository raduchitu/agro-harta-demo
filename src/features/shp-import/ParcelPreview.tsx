import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Message } from '@/components/ui/Message';
import { COUNTIES } from '@/domain/counties';
import type { County, RoIdentifier } from '@/domain/types';
import type { ParsedShp } from '@/gis/shpImport';
import { today } from '@/lib/dates';
import { RefusedError } from '@/lib/errors';
import { boundsOf, MapView, useIsDemoMap, type PolygonLayer, type PolygonStyle } from '@/map';
import { PARCEL_OUTLINE } from '@/map/layers/cropStyle';
import { usePhysicalBlocks, useScopedData, useUi, type ImportParcel } from '@/store';
import { ImportConfirmation, type ImportDestination } from './ImportConfirmation';
import { cellText, cropText, parcelWarningTexts, warningTexts } from './importPreview';
import { MissingLocation } from './MissingLocation';
import {
  answerAll,
  answerFor,
  answerOne,
  applyAnswers,
  checkParcels,
  NO_ANSWER,
  resolveParcels,
  toImportParcels,
  type LocationAnswer,
  type PreviewParcel,
} from './previewParcels';

/** A light fill, so that the satellite image shows whether the parcels are in the right place. */
const PREVIEW_STYLE: PolygonStyle = {
  fill: PARCEL_OUTLINE.stroke,
  fillOpacity: 0.2,
  ...PARCEL_OUTLINE,
};

interface ParcelPreviewProps {
  shp: ParsedShp;
  /** `undefined` while none is chosen. */
  roIdentifier: RoIdentifier | undefined;
  destination: ImportDestination;
  /** Called after the parcels are stored for this RO identifier. */
  onImported: (roIdentifier: RoIdentifier) => void;
}

/**
 * The parcels of a file that is not imported yet, with the warnings about them. It asks for the
 * locations that are missing. The answers live here, so that another file discards them, and a
 * refused import or another client keeps them.
 */
export function ParcelPreview({ shp, roIdentifier, destination, onImported }: ParcelPreviewProps) {
  const { t } = useTranslation('shpImport');
  const blocks = usePhysicalBlocks();
  const { parcels: storedParcels } = useScopedData();
  const confirmImport = useUi((state) => state.confirmImport);
  const [county, setCounty] = useState<LocationAnswer<County>>(NO_ANSWER);
  const [locality, setLocality] = useState<LocationAnswer<string>>(NO_ANSWER);
  const [storageFull, setStorageFull] = useState(false);

  const resolved = useMemo(
    () => resolveParcels(shp.parcels, blocks, Number(today().slice(0, 4))),
    [shp.parcels, blocks],
  );
  // By the source and not by the value, so that the question stays open after the answer.
  const asksCounty = resolved.some((parcel) => parcel.county.source === 'user');
  const asksLocality = resolved.some((parcel) => parcel.locality.source === 'user');
  const warnings = [
    ...warningTexts(shp, t),
    ...parcelWarningTexts(
      checkParcels(resolved, roIdentifier, storedParcels),
      roIdentifier?.code ?? '',
      t,
    ),
  ];
  const parcels = applyAnswers(resolved, county, locality);
  const importParcels = toImportParcels(parcels);

  const confirm = (chosen: RoIdentifier, complete: ImportParcel[]) => {
    try {
      confirmImport({
        roIdentifierId: chosen.id,
        fileName: shp.fileName,
        crsSource: shp.crsSource,
        warnings,
        parcels: complete,
      });
    } catch (error) {
      if (!(error instanceof RefusedError) || error.reason !== 'storageFull') throw error;
      setStorageFull(true);
      return;
    }
    onImported(chosen);
  };

  return (
    <section aria-label={t('preview')} className="space-y-3">
      <h2 className="text-sm font-semibold text-stone-800">
        {t('previewSummary', { name: shp.fileName, count: shp.parcels.length })}
      </h2>
      {warnings.map((warning) => (
        <Message key={warning} kind="warning">
          {warning}
        </Message>
      ))}
      {(asksCounty || asksLocality) && (
        <MissingLocation
          county={asksCounty ? county.common : undefined}
          locality={asksLocality ? locality.common : undefined}
          onCountyChange={(value) => {
            setCounty(answerAll(county, value));
          }}
          onLocalityChange={(value) => {
            setLocality(answerAll(locality, value));
          }}
        />
      )}
      <PreviewMap shp={shp} />
      <PreviewTable
        parcels={parcels}
        dateColumns={shp.dateColumns}
        county={county}
        locality={locality}
        onCountyChange={setCounty}
        onLocalityChange={setLocality}
      />
      <ImportConfirmation
        key={roIdentifier?.id ?? ''}
        destination={destination}
        roCode={roIdentifier?.code}
        parcelCount={shp.parcels.length}
        complete={importParcels !== null}
        storageFull={storageFull}
        onConfirm={() => {
          if (roIdentifier && importParcels) confirm(roIdentifier, importParcels);
        }}
      />
    </section>
  );
}

function PreviewMap({ shp: { parcels } }: { shp: ParsedShp }) {
  const { t } = useTranslation('shpImport');
  const isDemoMap = useIsDemoMap();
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
      {isDemoMap && (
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

const CELL_FIELD_STYLE =
  'w-40 rounded border border-stone-300 bg-white px-1 py-0.5 focus-visible:outline-2 focus-visible:outline-green-700';

interface PreviewTableProps {
  parcels: PreviewParcel[];
  dateColumns: string[];
  county: LocationAnswer<County>;
  locality: LocationAnswer<string>;
  onCountyChange: (answer: LocationAnswer<County>) => void;
  onLocalityChange: (answer: LocationAnswer<string>) => void;
}

function PreviewTable({
  parcels,
  dateColumns,
  county,
  locality,
  onCountyChange,
  onLocalityChange,
}: PreviewTableProps) {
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
            {[t('number'), t('county'), t('locality'), t('crop'), ...columns].map((name, index) => (
              <th key={index} className="px-2 font-medium whitespace-nowrap">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {parcels.map((parcel, index) => (
            <tr key={index} className="h-7 border-b border-stone-100">
              <td className="px-2 font-medium whitespace-nowrap">{parcel.number}</td>
              <td className="px-2 whitespace-nowrap">
                {parcel.county.source === 'user' ? (
                  <select
                    aria-label={t('countyOf', { number: parcel.number })}
                    className={CELL_FIELD_STYLE}
                    value={answerFor(county, index)}
                    onChange={({ target }) => {
                      const chosen = COUNTIES.find((name) => name === target.value);
                      onCountyChange(answerOne(county, index, chosen ?? ''));
                    }}
                  >
                    <option value="">{t('choose', { ns: 'common' })}</option>
                    {COUNTIES.map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                ) : (
                  parcel.county.value
                )}
              </td>
              <td className="px-2 whitespace-nowrap">
                {parcel.locality.source === 'user' ? (
                  <input
                    type="text"
                    aria-label={t('localityOf', { number: parcel.number })}
                    className={CELL_FIELD_STYLE}
                    value={answerFor(locality, index)}
                    onChange={({ target }) => {
                      onLocalityChange(answerOne(locality, index, target.value));
                    }}
                  />
                ) : (
                  parcel.locality.value
                )}
              </td>
              <td className="px-2 whitespace-nowrap">{cropText(parcel.crop, t)}</td>
              {columns.map((name) => (
                <td key={name} className="px-2 whitespace-nowrap">
                  {cellText(parcel.attributes[name], dateColumns.includes(name), t)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
