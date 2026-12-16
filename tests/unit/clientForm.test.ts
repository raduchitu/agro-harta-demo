import { describe, expect, it } from 'vitest';
import { generateSeed } from '@/data/generateSeed';
import {
  checkClientForm,
  EMPTY_CLIENT_FORM,
  toClientForm,
  type ClientFormErrors,
  type ClientFormValues,
  type ClientType,
} from '@/features/clients/clientForm';

// Duplicate values are in `clientRecords.test.ts`, where each case also runs through the store.
const data = generateSeed({ referenceDate: '2026-06-01' });
const [holding] = data.holdings;
const [company] = data.companies;
const [farmer] = data.farmers;
if (!holding || !company || !farmer) throw new Error('No clients');

const VALID: ClientFormValues = {
  name: ' Client test ',
  taxId: ' RO123 ',
  cnp: ' TEST-2 ',
  county: 'Dolj',
  holdingId: 'holding-02',
};
const check = (type: ClientType, values: Partial<ClientFormValues>, id?: string) =>
  checkClientForm(type, id, { ...VALID, ...values }, data);

describe('a valid client form', () => {
  it('gives only the fields of the client type, without outer spaces', () => {
    expect(check('holding', {})).toEqual({
      errors: {},
      client: { type: 'holding', draft: { name: 'Client test' } },
    });
    expect(check('company', {})).toEqual({
      errors: {},
      client: {
        type: 'company',
        draft: { name: 'Client test', taxId: 'RO123', county: 'Dolj', holdingId: 'holding-02' },
      },
    });
    expect(check('farmer', {})).toEqual({
      errors: {},
      client: { type: 'farmer', draft: { name: 'Client test', cnp: 'TEST-2', county: 'Dolj' } },
    });
  });

  it('gives an independent company when no holding is chosen', () => {
    expect(check('company', { holdingId: '' }).client).toMatchObject({
      draft: { holdingId: null },
    });
  });

  it.each([
    { type: 'holding' as const, record: holding },
    { type: 'company' as const, record: company },
    { type: 'company' as const, record: { ...company, holdingId: null } },
    { type: 'farmer' as const, record: farmer },
  ])('comes from a saved $type and gives the same record', (edited) => {
    expect(checkClientForm(edited.type, edited.record.id, toClientForm(edited), data)).toEqual({
      errors: {},
      client: { type: edited.type, draft: edited.record },
    });
  });
});

describe('an invalid client form', () => {
  it('starts empty for a new client', () => {
    expect(toClientForm({ type: 'company', record: undefined })).toEqual(EMPTY_CLIENT_FORM);
  });

  it.each<[ClientType, ClientFormErrors]>([
    ['holding', { name: 'nameMissing' }],
    ['company', { name: 'nameMissing', taxId: 'taxIdMissing', county: 'countyMissing' }],
    ['farmer', { name: 'nameMissing', cnp: 'cnpMissing', county: 'countyMissing' }],
  ])('names every missing field of a %s together, also with spaces only', (type, errors) => {
    expect(check(type, EMPTY_CLIENT_FORM)).toEqual({ errors, client: null });
    const spaces = { ...EMPTY_CLIENT_FORM, name: ' ', taxId: ' ', cnp: ' ' };
    expect(check(type, spaces)).toEqual({ errors, client: null });
  });

  it.each(['RO', 'ro '])('needs more of a CUI than "%s"', (taxId) => {
    expect(check('company', { taxId })).toEqual({
      errors: { taxId: 'taxIdMissing' },
      client: null,
    });
  });

  it.each(['company', 'farmer'] as const)('needs the county of a %s', (type) => {
    expect(check(type, { county: '' })).toEqual({
      errors: { county: 'countyMissing' },
      client: null,
    });
  });
});
