import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DateField } from '@/components/ui/DateField';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Message } from '@/components/ui/Message';
import { Page } from '@/components/ui/Page';
import { PanelSection } from '@/components/ui/PanelSection';
import { SelectField } from '@/components/ui/SelectField';
import { Tabs } from '@/components/ui/Tabs';
import { TextField } from '@/components/ui/TextField';
import { CROP_TYPES, type CropType } from '@/domain/types';
import type { ParcelTabId } from '@/features/parcel-details/ParcelPanel';
import { parseDecimal } from '@/lib/format';
import { PARCEL_TABS } from '../parcelTabs';

function SampleForm() {
  const { t } = useTranslation(['app', 'common']);
  const [name, setName] = useState('');
  const [area, setArea] = useState('');
  const [crop, setCrop] = useState<CropType | ''>('');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const errors = {
    name: name.trim() ? undefined : t('components.nameMissing'),
    area: parseDecimal(area) === null ? t('components.areaInvalid') : undefined,
    crop: crop ? undefined : t('components.cropMissing'),
    date: date ? undefined : t('components.dateMissing'),
  };
  const shown = submitted ? errors : undefined;
  const valid = Object.values(errors).every((error) => error === undefined);

  return (
    <form
      noValidate
      className="max-w-sm space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
      }}
    >
      <TextField
        label={t('components.name')}
        value={name}
        onValueChange={setName}
        error={shown?.name}
      />
      <TextField
        label={t('components.area')}
        inputMode="decimal"
        value={area}
        onValueChange={setArea}
        error={shown?.area}
      />
      <SelectField
        label={t('components.crop')}
        options={CROP_TYPES.map((type) => ({ value: type, label: t(`common:crop.${type}`) }))}
        value={crop}
        onValueChange={setCrop}
        error={shown?.crop}
      />
      <DateField
        label={t('components.date')}
        value={date}
        onValueChange={setDate}
        error={shown?.date}
      />
      <TextField label={t('components.notes')} multiline value={notes} onValueChange={setNotes} />
      <Button type="submit" variant="primary">
        {t('common:save')}
      </Button>
      {submitted && valid && <Message kind="success">{t('components.saved')}</Message>}
    </form>
  );
}

function SampleTabs() {
  const { t } = useTranslation(['app', 'parcelDetails']);
  const [tab, setTab] = useState<ParcelTabId>('general');
  return (
    <Tabs
      label={t('components.tabsLabel')}
      tabs={PARCEL_TABS.map(({ id }) => {
        const name = t(`parcelDetails:tabs.${id}`);
        return {
          id,
          label: name,
          content: <p className="p-3 text-sm">{t('components.tabContent', { name })}</p>,
        };
      })}
      selected={tab}
      onSelect={setTab}
    />
  );
}

/** Holds its own state, so that the dialog discards the text when it closes. */
function SampleDialogForm({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation(['app', 'common']);
  const [name, setName] = useState('');
  return (
    <div className="mt-4 space-y-4">
      <TextField label={t('components.name')} value={name} onValueChange={setName} />
      <Button onClick={onClose}>{t('common:close')}</Button>
    </div>
  );
}

function SampleDialogs() {
  const { t } = useTranslation(['app', 'common']);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  return (
    <div className="flex gap-2">
      <Button
        onClick={() => {
          setDialogOpen(true);
        }}
      >
        {t('components.openDialog')}
      </Button>
      <Button
        onClick={() => {
          setConfirmOpen(true);
        }}
      >
        {t('components.openConfirm')}
      </Button>
      <Dialog
        open={dialogOpen}
        title={t('components.dialogTitle')}
        onClose={() => {
          setDialogOpen(false);
        }}
      >
        <SampleDialogForm
          onClose={() => {
            setDialogOpen(false);
          }}
        />
      </Dialog>
      <ConfirmDialog
        open={confirmOpen}
        title={t('components.confirmTitle')}
        text={t('components.confirmText')}
        confirmLabel={t('common:delete')}
        onConfirm={() => undefined}
        onClose={() => {
          setConfirmOpen(false);
        }}
      />
    </div>
  );
}

/** Every shared component, for the epics that use them. Not in the navigation (AD-12). */
export function ComponentsScreen() {
  const { t } = useTranslation('app');
  return (
    <Page title={t('components.title')}>
      <PanelSection title={t('components.buttons')}>
        <div className="flex gap-2">
          <Button variant="primary">{t('components.primary')}</Button>
          <Button>{t('components.secondary')}</Button>
          <Button variant="danger">{t('components.danger')}</Button>
          <Button disabled>{t('components.disabled')}</Button>
        </div>
      </PanelSection>
      <PanelSection title={t('components.form')}>
        <SampleForm />
      </PanelSection>
      <PanelSection title={t('components.tabs')}>
        {/* As wide as the right panel of the map screen. */}
        <div className="w-80 border border-stone-200">
          <SampleTabs />
        </div>
      </PanelSection>
      <PanelSection title={t('components.dialogs')}>
        <SampleDialogs />
      </PanelSection>
      <PanelSection title={t('components.messages')}>
        <div className="max-w-sm space-y-2">
          <Message kind="info">{t('components.info')}</Message>
          <Message kind="success">{t('components.success')}</Message>
          <Message kind="warning">{t('components.warning')}</Message>
          <Message kind="error">{t('components.error')}</Message>
        </div>
      </PanelSection>
      <PanelSection title={t('components.emptyState')}>
        <EmptyState title={t('components.emptyStateTitle')} text={t('components.emptyStateText')} />
      </PanelSection>
    </Page>
  );
}
