/** Values and checks of the policy form, without React. */
import { exceedsArea } from '@/domain/parcel';
import { CROP_TYPES, type CropType, type InsurancePolicy, type IsoDate } from '@/domain/types';
import { formatHectares, parseDecimal } from '@/lib/format';

export const EARLIEST_POLICY_START: IsoDate = '2000-01-01';

/** Uncultivated land has no crop to insure. */
export const INSURABLE_CROPS: readonly CropType[] = CROP_TYPES.filter(
  (type) => type !== 'uncultivated',
);

const RON = new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Two decimals in the Romanian style, without the currency: `184.537,00`. */
export function formatRon(amountRon: number): string {
  return RON.format(amountRon);
}

/** The fields hold text, as the user typed it. `''` is an empty field. */
export interface PolicyFormValues {
  policyNumber: string;
  provider: string;
  product: string;
  area: string;
  crop: CropType | '';
  amount: string;
  startsOn: IsoDate;
  endsOn: IsoDate;
}

export const EMPTY_POLICY_FORM: PolicyFormValues = {
  policyNumber: '',
  provider: '',
  product: '',
  area: '',
  crop: '',
  amount: '',
  startsOn: '',
  endsOn: '',
};

export function toPolicyForm(policy: InsurancePolicy): PolicyFormValues {
  return {
    policyNumber: policy.policyNumber,
    provider: policy.provider,
    product: policy.product,
    area: formatHectares(policy.insuredAreaHa),
    crop: policy.insuredCrop,
    amount: formatRon(policy.insuredAmountRon),
    startsOn: policy.startsOn,
    endsOn: policy.endsOn,
  };
}

export function isPolicyFormChanged(start: PolicyFormValues, values: PolicyFormValues): boolean {
  return (
    values.policyNumber !== start.policyNumber ||
    values.provider !== start.provider ||
    values.product !== start.product ||
    values.area !== start.area ||
    values.crop !== start.crop ||
    values.amount !== start.amount ||
    values.startsOn !== start.startsOn ||
    values.endsOn !== start.endsOn
  );
}

/** The keys of the messages under `policy.errors` in the texts. */
export interface PolicyFormErrors {
  policyNumber?: 'numberMissing';
  provider?: 'providerMissing';
  product?: 'productMissing';
  area?: 'areaMissing' | 'areaInvalid' | 'areaTooLarge';
  crop?: 'cropMissing';
  amount?: 'amountMissing' | 'amountInvalid';
  startsOn?: 'startMissing' | 'startTooEarly';
  endsOn?: 'endMissing' | 'endBeforeStart';
}

export interface PolicyFormCheck {
  errors: PolicyFormErrors;
  /** `null` while there is an error. */
  policy: Omit<InsurancePolicy, 'id' | 'parcelId'> | null;
}

function areaError(
  text: string,
  areaHa: number | null,
  parcelAreaHa: number,
): PolicyFormErrors['area'] {
  if (text === '') return 'areaMissing';
  // Above zero after rounding to two decimals, so `0,001` is refused too.
  if (areaHa === null || !exceedsArea(areaHa, 0)) return 'areaInvalid';
  return exceedsArea(areaHa, parcelAreaHa) ? 'areaTooLarge' : undefined;
}

function amountError(text: string, amountRon: number | null): PolicyFormErrors['amount'] {
  if (text === '') return 'amountMissing';
  // Less than half a ban is shown as `0,00`, so it counts as zero, like the area.
  return amountRon === null || Math.round(amountRon * 100) === 0 ? 'amountInvalid' : undefined;
}

// ISO dates compare as text.
function startError(startsOn: IsoDate): PolicyFormErrors['startsOn'] {
  if (!startsOn) return 'startMissing';
  return startsOn < EARLIEST_POLICY_START ? 'startTooEarly' : undefined;
}

export function checkPolicyForm(values: PolicyFormValues, parcelAreaHa: number): PolicyFormCheck {
  const { crop, startsOn, endsOn } = values;
  const policyNumber = values.policyNumber.trim();
  const provider = values.provider.trim();
  const product = values.product.trim();
  const areaHa = parseDecimal(values.area);
  const amountRon = parseDecimal(values.amount);
  const wrongArea = areaError(values.area.trim(), areaHa, parcelAreaHa);
  const wrongAmount = amountError(values.amount.trim(), amountRon);
  const wrongStart = startError(startsOn);

  const errors: PolicyFormErrors = {};
  if (!policyNumber) errors.policyNumber = 'numberMissing';
  if (!provider) errors.provider = 'providerMissing';
  if (!product) errors.product = 'productMissing';
  if (wrongArea) errors.area = wrongArea;
  if (!crop) errors.crop = 'cropMissing';
  if (wrongAmount) errors.amount = wrongAmount;
  if (wrongStart) errors.startsOn = wrongStart;
  if (!endsOn) errors.endsOn = 'endMissing';
  // Only against a valid start, so that one wrong start gives one message.
  else if (!wrongStart && endsOn < startsOn) errors.endsOn = 'endBeforeStart';

  if (!crop || areaHa === null || amountRon === null || Object.keys(errors).length > 0) {
    return { errors, policy: null };
  }
  return {
    errors,
    policy: {
      policyNumber,
      provider,
      product,
      insuredAreaHa: areaHa,
      insuredCrop: crop,
      insuredAmountRon: amountRon,
      startsOn,
      endsOn,
    },
  };
}
