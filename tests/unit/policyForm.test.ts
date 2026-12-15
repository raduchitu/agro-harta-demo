import { describe, expect, it } from 'vitest';
import type { InsurancePolicy } from '@/domain/types';
import {
  checkPolicyForm,
  EMPTY_POLICY_FORM,
  formatRon,
  INSURABLE_CROPS,
  isPolicyFormChanged,
  toPolicyForm,
  type PolicyFormErrors,
  type PolicyFormValues,
} from '@/features/insurance/policyForm';

const PARCEL_AREA_HA = 32.709;

const VALID: PolicyFormValues = {
  policyNumber: 'TEST-1',
  provider: 'Asigurător test',
  product: 'Produs test',
  area: '32,71',
  crop: 'wheat',
  amount: '150.000,50',
  startsOn: '2026-12-15',
  endsOn: '2027-12-14',
};
const check = (values: Partial<PolicyFormValues>, parcelAreaHa = PARCEL_AREA_HA) =>
  checkPolicyForm({ ...VALID, ...values }, parcelAreaHa);

describe('a valid policy form', () => {
  it('gives the values of the record', () => {
    expect(
      check({ policyNumber: ' TEST-1 ', provider: ' Asigurător test', product: 'Produs test ' }),
    ).toEqual({
      errors: {},
      policy: {
        policyNumber: 'TEST-1',
        provider: 'Asigurător test',
        product: 'Produs test',
        insuredAreaHa: 32.71,
        insuredCrop: 'wheat',
        insuredAmountRon: 150000.5,
        startsOn: '2026-12-15',
        endsOn: '2027-12-14',
      },
    });
  });

  it('comes from each saved policy', () => {
    const saved: InsurancePolicy = {
      id: 'policy-1',
      parcelId: 'parcel-001',
      policyNumber: 'DEMO-1',
      provider: 'Asigurător test',
      product: 'Produs test',
      insuredAreaHa: 30.9,
      insuredCrop: 'corn',
      insuredAmountRon: 184537,
      startsOn: '2026-07-03',
      endsOn: '2027-07-03',
    };
    const values = toPolicyForm(saved);
    expect(values).toEqual({
      policyNumber: 'DEMO-1',
      provider: 'Asigurător test',
      product: 'Produs test',
      area: '30,90',
      crop: 'corn',
      amount: '184.537,00',
      startsOn: '2026-07-03',
      endsOn: '2027-07-03',
    });
    const { errors, policy } = check(values);
    expect(errors).toEqual({});
    expect({ id: saved.id, parcelId: saved.parcelId, ...policy }).toEqual(saved);
  });

  it.each<[string, Partial<PolicyFormValues>]>([
    ['one day', { startsOn: '2026-12-15', endsOn: '2026-12-15' }],
    ['a start on 1 January 2000', { startsOn: '2000-01-01' }],
    ['the smallest amount', { amount: '0,01' }],
    ['the smallest area', { area: '0,01' }],
  ])('can have %s', (_case, values) => {
    expect(check(values).errors).toEqual({});
    expect(check(values).policy).not.toBeNull();
  });
});

describe('an invalid policy form', () => {
  it.each<[string, Partial<PolicyFormValues>, PolicyFormErrors]>([
    [
      'all values missing',
      EMPTY_POLICY_FORM,
      {
        policyNumber: 'numberMissing',
        provider: 'providerMissing',
        product: 'productMissing',
        area: 'areaMissing',
        crop: 'cropMissing',
        amount: 'amountMissing',
        startsOn: 'startMissing',
        endsOn: 'endMissing',
      },
    ],
    [
      'spaces only',
      { policyNumber: ' ', provider: ' ', product: ' ', area: ' ', amount: ' ' },
      {
        policyNumber: 'numberMissing',
        provider: 'providerMissing',
        product: 'productMissing',
        area: 'areaMissing',
        amount: 'amountMissing',
      },
    ],
    ['a zero area', { area: '0' }, { area: 'areaInvalid' }],
    ['an area that rounds to zero', { area: '0,001' }, { area: 'areaInvalid' }],
    ['an area that is text', { area: 'abc' }, { area: 'areaInvalid' }],
    ['an area above the parcel area', { area: '100' }, { area: 'areaTooLarge' }],
    ['a zero amount', { amount: '0' }, { amount: 'amountInvalid' }],
    ['an amount that rounds to zero', { amount: '0,001' }, { amount: 'amountInvalid' }],
    ['an amount that is text', { amount: 'abc' }, { amount: 'amountInvalid' }],
    ['a start before 2000', { startsOn: '1999-12-31' }, { startsOn: 'startTooEarly' }],
    ['a start year of two digits', { startsOn: '0026-12-15' }, { startsOn: 'startTooEarly' }],
    ['the end before the start', { endsOn: '2026-12-14' }, { endsOn: 'endBeforeStart' }],
    // Only the start is wrong here, so the end gets no second message.
    [
      'a start that is too early and an earlier end',
      { startsOn: '1999-12-31', endsOn: '1999-12-30' },
      { startsOn: 'startTooEarly' },
    ],
    ['no start', { startsOn: '' }, { startsOn: 'startMissing' }],
  ])('with %s names the field and gives no policy', (_case, values, errors) => {
    expect(check(values)).toEqual({ errors, policy: null });
  });

  it('compares both areas at two decimals', () => {
    expect(check({ area: '20.00' }, 19.996).errors).toEqual({});
    expect(check({ area: '20.01' }, 19.996).errors).toEqual({ area: 'areaTooLarge' });
  });
});

it('offers every crop type except uncultivated land', () => {
  expect(INSURABLE_CROPS).toHaveLength(9);
  expect(INSURABLE_CROPS).not.toContain('uncultivated');
});

it('shows an amount with two decimals in the Romanian style', () => {
  expect(formatRon(184537)).toBe('184.537,00');
  expect(formatRon(0.5)).toBe('0,50');
});

describe('unsaved input', () => {
  it.each<Partial<PolicyFormValues>>([
    { policyNumber: 'x' },
    { provider: 'x' },
    { product: 'x' },
    { area: '32,7' },
    { crop: 'corn' },
    { amount: '1' },
    { startsOn: '' },
    { endsOn: '' },
  ])('is the difference %o from the starting text', (changed) => {
    expect(isPolicyFormChanged(VALID, { ...VALID })).toBe(false);
    expect(isPolicyFormChanged(VALID, { ...VALID, ...changed })).toBe(true);
  });
});
