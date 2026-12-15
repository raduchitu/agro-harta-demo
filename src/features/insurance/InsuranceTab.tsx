import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DateField } from '@/components/ui/DateField';
import { PanelSection } from '@/components/ui/PanelSection';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { EXPIRY_WARNING_DAYS, policyTerm } from '@/domain/coverage';
import type { InsurancePolicy } from '@/domain/types';
import { today } from '@/lib/dates';
import { formatDate, formatHectares } from '@/lib/format';
import { useParcelSummaries, usePermission, useScopedData, useUi, useUnsavedForm } from '@/store';
import {
  checkPolicyForm,
  EARLIEST_POLICY_START,
  EMPTY_POLICY_FORM,
  formatRon,
  INSURABLE_CROPS,
  isPolicyFormChanged,
  toPolicyForm,
  type PolicyFormValues,
} from './policyForm';

/** Chromium accepts a typed year of five digits, which is no `YYYY-MM-DD` date and sorts wrong. */
const LAST_FOUR_DIGIT_DATE = '9999-12-31';

/** The coverage status and the policy of the parcel, and above them the form while it is open. */
export function InsuranceTab({ parcelId }: { parcelId: string }) {
  const { t } = useTranslation(['insurance', 'common']);
  const parcel = useParcelSummaries().find(({ id }) => id === parcelId);
  const policy = useScopedData().policies.find((candidate) => candidate.parcelId === parcelId);
  const canEdit = usePermission('insurance.edit');
  const deletePolicy = useUi((state) => state.deletePolicy);
  const [formOpen, setFormOpen] = useState(false);
  /** The policy in the question before a deletion. */
  const [deleting, setDeleting] = useState<InsurancePolicy | null>(null);
  if (!parcel) return null;

  const openForm = () => {
    setFormOpen(true);
  };
  return (
    <>
      {canEdit && formOpen && (
        <PolicyForm
          parcelId={parcelId}
          parcelAreaHa={parcel.areaHa}
          policy={policy ?? null}
          onClose={() => {
            setFormOpen(false);
          }}
        />
      )}
      <PanelSection
        title={t('policy.title')}
        action={
          canEdit &&
          !policy && (
            <Button disabled={formOpen} onClick={openForm}>
              {t('common:add')}
            </Button>
          )
        }
      >
        {/* `minmax(0,1fr)` lets a long name without spaces wrap instead of widening the panel. */}
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm break-words">
          <dt className="text-stone-500">{t('policy.status')}</dt>
          <dd className="font-medium">{t(`common:coverage.${parcel.status}`)}</dd>
          {policy && <PolicyDetails policy={policy} />}
        </dl>
        {!policy && <p className="mt-2 text-sm text-stone-500">{t('policy.none')}</p>}
        {canEdit && policy && (
          <div className="mt-3 flex justify-end gap-2">
            <Button disabled={formOpen} onClick={openForm}>
              {t('common:edit')}
            </Button>
            <Button
              disabled={formOpen}
              onClick={() => {
                setDeleting(policy);
              }}
            >
              {t('common:delete')}
            </Button>
          </div>
        )}
      </PanelSection>
      {/* The dialog inherits the wrapping, which a long name without spaces needs. */}
      <div className="break-words">
        <ConfirmDialog
          open={deleting !== null}
          title={t('policy.deleteTitle')}
          text={
            deleting
              ? t('policy.deleteText', {
                  number: deleting.policyNumber,
                  provider: deleting.provider,
                })
              : ''
          }
          confirmLabel={t('common:delete')}
          onConfirm={() => {
            if (deleting) deletePolicy(deleting.id);
          }}
          onClose={() => {
            setDeleting(null);
          }}
        />
      </div>
    </>
  );
}

function PolicyDetails({ policy }: { policy: InsurancePolicy }) {
  const { t } = useTranslation(['insurance', 'common']);
  const rows = [
    {
      label: t('policy.term'),
      value: t(`policy.terms.${policyTerm(policy, today())}`, { days: EXPIRY_WARNING_DAYS }),
    },
    { label: t('policy.fields.policyNumber'), value: policy.policyNumber },
    { label: t('policy.fields.provider'), value: policy.provider },
    { label: t('policy.fields.product'), value: policy.product },
    {
      label: t('policy.area'),
      value: t('policy.areaValue', { area: formatHectares(policy.insuredAreaHa) }),
    },
    { label: t('policy.fields.crop'), value: t(`common:crop.${policy.insuredCrop}`) },
    {
      label: t('policy.amount'),
      value: t('policy.amountValue', { amount: formatRon(policy.insuredAmountRon) }),
    },
    { label: t('policy.fields.startsOn'), value: formatDate(policy.startsOn) },
    { label: t('policy.fields.endsOn'), value: formatDate(policy.endsOn) },
  ];
  return rows.map(({ label, value }) => (
    <Fragment key={label}>
      <dt className="text-stone-500">{label}</dt>
      <dd>{value}</dd>
    </Fragment>
  ));
}

interface PolicyFormProps {
  parcelId: string;
  parcelAreaHa: number;
  /** `null` for a new policy. */
  policy: InsurancePolicy | null;
  /** Called after a save and after a cancel. */
  onClose: () => void;
}

/** Mounted only while it is open, so each opening starts with fresh values. */
function PolicyForm({ parcelId, parcelAreaHa, policy, onClose }: PolicyFormProps) {
  const { t } = useTranslation(['insurance', 'common']);
  const savePolicy = useUi((state) => state.savePolicy);
  const [start] = useState<PolicyFormValues>(() =>
    policy ? toPolicyForm(policy) : EMPTY_POLICY_FORM,
  );
  const [values, setValues] = useState(start);
  const [submitted, setSubmitted] = useState(false);
  useUnsavedForm('policy', isPolicyFormChanged(start, values));

  const checked = checkPolicyForm(values, parcelAreaHa);
  const errors = submitted ? checked.errors : {};
  const change = (changed: Partial<PolicyFormValues>) => {
    setValues({ ...values, ...changed });
  };

  return (
    <PanelSection title={policy ? t('policy.editTitle') : t('policy.addTitle')}>
      <form
        noValidate
        className="max-w-sm space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
          if (!checked.policy) return;
          savePolicy({ ...checked.policy, parcelId, ...(policy && { id: policy.id }) });
          onClose();
        }}
      >
        <TextField
          // The form opens above the policy, which can be scrolled down; the focus shows the form.
          autoFocus
          label={t('policy.fields.policyNumber')}
          value={values.policyNumber}
          onValueChange={(policyNumber) => {
            change({ policyNumber });
          }}
          error={errors.policyNumber && t(`policy.errors.${errors.policyNumber}`)}
        />
        <TextField
          label={t('policy.fields.provider')}
          value={values.provider}
          onValueChange={(provider) => {
            change({ provider });
          }}
          error={errors.provider && t(`policy.errors.${errors.provider}`)}
        />
        <TextField
          label={t('policy.fields.product')}
          value={values.product}
          onValueChange={(product) => {
            change({ product });
          }}
          error={errors.product && t(`policy.errors.${errors.product}`)}
        />
        <TextField
          label={t('policy.fields.area')}
          inputMode="decimal"
          value={values.area}
          onValueChange={(area) => {
            change({ area });
          }}
          error={
            errors.area && t(`policy.errors.${errors.area}`, { area: formatHectares(parcelAreaHa) })
          }
        />
        <SelectField
          label={t('policy.fields.crop')}
          options={INSURABLE_CROPS.map((type) => ({
            value: type,
            label: t(`common:crop.${type}`),
          }))}
          value={values.crop}
          onValueChange={(crop) => {
            change({ crop });
          }}
          error={errors.crop && t(`policy.errors.${errors.crop}`)}
        />
        <TextField
          label={t('policy.fields.amount')}
          inputMode="decimal"
          value={values.amount}
          onValueChange={(amount) => {
            change({ amount });
          }}
          error={errors.amount && t(`policy.errors.${errors.amount}`)}
        />
        <DateField
          label={t('policy.fields.startsOn')}
          max={LAST_FOUR_DIGIT_DATE}
          value={values.startsOn}
          onValueChange={(startsOn) => {
            change({ startsOn });
          }}
          error={
            errors.startsOn &&
            t(`policy.errors.${errors.startsOn}`, { earliest: formatDate(EARLIEST_POLICY_START) })
          }
        />
        <DateField
          label={t('policy.fields.endsOn')}
          max={LAST_FOUR_DIGIT_DATE}
          value={values.endsOn}
          onValueChange={(endsOn) => {
            change({ endsOn });
          }}
          error={errors.endsOn && t(`policy.errors.${errors.endsOn}`)}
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
