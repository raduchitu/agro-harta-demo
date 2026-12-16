import type { Polygon } from 'geojson';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Message } from '@/components/ui/Message';
import { effectiveGeometry } from '@/domain/parcel';
import type { Parcel } from '@/domain/types';
import { today } from '@/lib/dates';
import { formatHectares } from '@/lib/format';
import { parcelView, type EditSession, type MapAdapter } from '@/map';
import { useParcelSummaries, usePermission, useScopedData, useUi } from '@/store';
import { editablePolygon, shapeProblem } from './boundaryShape';
import { largerRecords } from './largerRecords';

/** The boundary editor of the selected parcel, and the warning about its larger records. */
export function EditToolbar({ adapter }: { adapter: MapAdapter }) {
  const selectedParcelId = useUi((state) => state.selectedParcelId);
  const parcel = useScopedData().parcels.find(({ id }) => id === selectedParcelId);
  const canEdit = usePermission('parcels.editBoundary');
  if (!parcel) return null;
  return (
    // Beside the labels and past the width of the legend, which can be as high as the map. Only the
    // children take the pointer: the empty space around them belongs to the map.
    <div className="pointer-events-none absolute top-0 left-44 w-96 space-y-2 *:pointer-events-auto">
      {canEdit && <BoundaryEditor adapter={adapter} parcel={parcel} />}
      <LargerRecordsWarning parcelId={parcel.id} />
    </div>
  );
}

interface OpenEdit {
  session: EditSession;
  /** The first draft. Not the stored boundary, because the session rounds the coordinates. */
  start: Polygon;
  draft: Polygon;
}

const isSameBoundary = (a: Polygon, b: Polygon): boolean =>
  JSON.stringify(a.coordinates) === JSON.stringify(b.coordinates);

/**
 * Starts, saves and cancels an edit, and resets the boundary. The selected parcel cannot change
 * while an edit is open.
 */
function BoundaryEditor({ adapter, parcel }: { adapter: MapAdapter; parcel: Parcel }) {
  const { t } = useTranslation(['boundaryEditing', 'common']);
  const setLayerVisible = useUi((state) => state.setLayerVisible);
  const setBoundaryEditOpen = useUi((state) => state.setBoundaryEditOpen);
  const saveBoundary = useUi((state) => state.saveBoundary);
  const resetBoundary = useUi((state) => state.resetBoundary);
  const [edit, setEdit] = useState<OpenEdit | null>(null);
  const [askingReset, setAskingReset] = useState(false);

  const highlight = (parcelId: string | null) => {
    adapter.setSelection('parcels', parcelId);
    adapter.setSelection('insurance', parcelId);
  };
  const startEdit = (polygon: Polygon) => {
    const session = adapter.startEdit(polygon, {
      onChange: (draft) => {
        setEdit((open) => open && { ...open, draft });
      },
    });
    const start = session.draft();
    setEdit({ session, start, draft: start });
    setBoundaryEditOpen(true);
    // The same view and layer as after a click on the table row. The layers cannot change later.
    setLayerVisible('parcels', true);
    const { bounds, maxZoom } = parcelView(polygon);
    adapter.fitBounds(bounds, maxZoom);
    // Only on the map: clearing the selected parcel in the store would empty the right panel.
    highlight(null);
  };
  const endEdit = ({ session }: OpenEdit) => {
    session.stop();
    setEdit(null);
    setBoundaryEditOpen(false);
    highlight(parcel.id);
  };

  const polygon = editablePolygon(effectiveGeometry(parcel));
  const problem = edit && shapeProblem(edit.draft);
  const changed = edit !== null && !isSameBoundary(edit.start, edit.draft);
  const resetButton = (
    <Button
      disabled={parcel.geometryModified === null}
      onClick={() => {
        setAskingReset(true);
      }}
    >
      {t('reset.action')}
    </Button>
  );
  return (
    <>
      {!edit && !polygon && <Message kind="info">{t('notEditable')}</Message>}
      {!edit && polygon && (
        <>
          <Button
            className="shadow"
            onClick={() => {
              startEdit(polygon);
            }}
          >
            {t('edit')}
          </Button>
          {/* Only as wide as the button: the space beside it belongs to the map. White, because a
              disabled button is half transparent. */}
          <div className="flex w-fit rounded bg-white shadow">{resetButton}</div>
        </>
      )}
      {edit && (
        <section aria-label={t('editor')} className="space-y-2 rounded bg-white p-2 shadow">
          <ul className="text-xs text-stone-700">
            <li>{t('hint.move')}</li>
            <li>{t('hint.add')}</li>
            <li>{t('hint.remove')}</li>
            <li>{t('hint.moveParcel')}</li>
          </ul>
          {problem && <Message kind="error">{t(`problem.${problem}`)}</Message>}
          <div className="flex gap-2">
            <div className="mr-auto">{resetButton}</div>
            <Button
              onClick={() => {
                endEdit(edit);
              }}
            >
              {t('common:cancel')}
            </Button>
            <Button
              variant="primary"
              disabled={!changed || problem !== null}
              onClick={() => {
                // First the store: if it refuses, the edit stays open and the draft is not lost.
                saveBoundary(parcel.id, edit.draft);
                endEdit(edit);
              }}
            >
              {t('common:save')}
            </Button>
          </div>
        </section>
      )}
      {/* Always here, also when a reset ends the edit: otherwise the dialog would be gone before it
          reports that it closed, and would open again. */}
      <ConfirmDialog
        open={askingReset}
        title={t('reset.title')}
        text={edit ? t('reset.textWithDraft') : t('reset.text')}
        confirmLabel={t('reset.confirm')}
        onConfirm={() => {
          // First the store, as for a save.
          resetBoundary(parcel.id);
          if (edit) endEdit(edit);
        }}
        onClose={() => {
          setAskingReset(false);
        }}
      />
    </>
  );
}

/** Every user who can select the parcel sees it. It follows the saved data, not the draft. */
function LargerRecordsWarning({ parcelId }: { parcelId: string }) {
  const { t } = useTranslation(['boundaryEditing', 'common']);
  const data = useScopedData();
  const parcel = useParcelSummaries().find(({ id }) => id === parcelId);
  if (!parcel) return null;
  const { crop, policy } = largerRecords(parcel, data, today());
  if (!crop && !policy) return null;
  return (
    <Message kind="warning">
      <p>{t('larger.title', { area: formatHectares(parcel.areaHa) })}</p>
      {/* A policy number can be long and without spaces. */}
      <ul className="list-disc pl-5 break-words">
        {crop && (
          <li>
            {t('larger.crop', {
              crop: t(`common:crop.${crop.type}`),
              area: formatHectares(crop.cultivatedAreaHa),
            })}
          </li>
        )}
        {policy && (
          <li>
            {t('larger.policy', {
              number: policy.policyNumber,
              area: formatHectares(policy.insuredAreaHa),
            })}
          </li>
        )}
      </ul>
    </Message>
  );
}
