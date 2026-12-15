import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { PanelSection } from '@/components/ui/PanelSection';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { CROP_KINDS, CROP_TYPES, type Crop } from '@/domain/types';
import { today } from '@/lib/dates';
import { formatHectares } from '@/lib/format';
import { useParcelSummaries, usePermission, useScopedData, useUi, useUnsavedForm } from '@/store';
import {
  checkCropForm,
  EARLIEST_SEASON,
  EMPTY_CROP_FORM,
  isCropFormChanged,
  latestSeason,
  listedCrops,
  toCropForm,
  type CropFormValues,
} from './cropForm';
import type { ParcelTabProps } from './ParcelPanel';

/** Every recorded crop, and above them one form at a time to add or edit a crop. */
export function CropsTab({ parcelId }: ParcelTabProps) {
  const { t } = useTranslation(['parcelDetails', 'common']);
  const crops = listedCrops(useScopedData().crops, parcelId);
  const canEdit = usePermission('parcels.editRecords');
  /** The crop in the form, `'new'`, or `null` while the form is closed. */
  const [edited, setEdited] = useState<Crop | 'new' | null>(null);
  const formOpen = edited !== null;

  return (
    <>
      {canEdit && formOpen && (
        <CropForm
          parcelId={parcelId}
          crop={edited === 'new' ? null : edited}
          onClose={() => {
            setEdited(null);
          }}
        />
      )}
      <PanelSection
        title={t('crops.title')}
        action={
          canEdit && (
            <Button
              disabled={formOpen}
              onClick={() => {
                setEdited('new');
              }}
            >
              {t('common:add')}
            </Button>
          )
        }
      >
        {crops.length === 0 ? (
          <p className="text-sm text-stone-500">{t('crops.none')}</p>
        ) : (
          <ul className="divide-y divide-stone-200 text-sm">
            {crops.map((crop) => {
              const name = t(`common:crop.${crop.type}`);
              const kind = t(`crops.kind.${crop.kind}`);
              return (
                <li key={crop.id} className="flex items-start justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <p className="font-medium">{name}</p>
                    <p>{t('crops.seasonAndKind', { season: crop.seasonYear, kind })}</p>
                    <p>{t('areaValue', { area: formatHectares(crop.cultivatedAreaHa) })}</p>
                    {crop.notes && (
                      <p className="break-words whitespace-pre-line text-stone-500">{crop.notes}</p>
                    )}
                  </div>
                  {canEdit && (
                    <Button
                      disabled={formOpen}
                      aria-label={t('crops.editLabel', {
                        crop: name,
                        season: crop.seasonYear,
                        kind,
                      })}
                      onClick={() => {
                        setEdited(crop);
                      }}
                    >
                      {t('common:edit')}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </PanelSection>
    </>
  );
}

interface CropFormProps extends ParcelTabProps {
  /** `null` for a new crop. */
  crop: Crop | null;
  /** Called after a save and after a cancel. */
  onClose: () => void;
}

/** Mounted only while it is open, so each opening starts with fresh values. */
function CropForm({ parcelId, crop, onClose }: CropFormProps) {
  const { t } = useTranslation(['parcelDetails', 'common']);
  const saveCrop = useUi((state) => state.saveCrop);
  const parcelAreaHa = useParcelSummaries().find(({ id }) => id === parcelId)?.areaHa ?? 0;
  const [start] = useState<CropFormValues>(() => (crop ? toCropForm(crop) : EMPTY_CROP_FORM));
  const [values, setValues] = useState(start);
  const [submitted, setSubmitted] = useState(false);
  useUnsavedForm('crop', isCropFormChanged(start, values));

  const currentYear = Number(today().slice(0, 4));
  const checked = checkCropForm(values, parcelAreaHa, currentYear);
  const errors = submitted ? checked.errors : {};
  const change = (changed: Partial<CropFormValues>) => {
    setValues({ ...values, ...changed });
  };

  return (
    <PanelSection title={crop ? t('crops.editTitle') : t('crops.addTitle')}>
      <form
        noValidate
        className="max-w-sm space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
          if (!checked.crop) return;
          saveCrop({ ...checked.crop, parcelId, ...(crop && { id: crop.id }) });
          onClose();
        }}
      >
        <SelectField
          // The form opens above the list, which can be scrolled down; the focus shows the form.
          autoFocus
          label={t('crops.fields.type')}
          options={CROP_TYPES.map((type) => ({ value: type, label: t(`common:crop.${type}`) }))}
          value={values.type}
          onValueChange={(type) => {
            change({ type });
          }}
          error={errors.type && t(`crops.errors.${errors.type}`)}
        />
        {/* The season and the kind name the record, so an edit cannot change them. */}
        <TextField
          label={t('crops.fields.season')}
          inputMode="numeric"
          disabled={crop !== null}
          value={values.season}
          onValueChange={(season) => {
            change({ season });
          }}
          error={
            errors.season &&
            t(`crops.errors.${errors.season}`, {
              earliest: EARLIEST_SEASON,
              latest: latestSeason(currentYear),
            })
          }
        />
        <SelectField
          label={t('crops.fields.kind')}
          options={CROP_KINDS.map((kind) => ({ value: kind, label: t(`crops.kind.${kind}`) }))}
          disabled={crop !== null}
          value={values.kind}
          onValueChange={(kind) => {
            change({ kind });
          }}
          error={errors.kind && t(`crops.errors.${errors.kind}`)}
        />
        <TextField
          label={t('crops.fields.area')}
          inputMode="decimal"
          value={values.area}
          onValueChange={(area) => {
            change({ area });
          }}
          error={
            errors.area && t(`crops.errors.${errors.area}`, { area: formatHectares(parcelAreaHa) })
          }
        />
        <TextField
          label={t('crops.fields.notes')}
          multiline
          value={values.notes}
          onValueChange={(notes) => {
            change({ notes });
          }}
        />
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>{t('common:cancel')}</Button>
          <Button type="submit" variant="primary">
            {t('common:save')}
          </Button>
        </div>
      </form>
    </PanelSection>
  );
}
