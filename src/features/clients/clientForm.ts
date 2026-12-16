/** Values and checks of the client form, without React. One form serves the three client types. */
import type { Company, County, Farmer, Holding } from '@/domain/types';
import type { Draft, ScopedData } from '@/store';

export type ClientType = 'holding' | 'company' | 'farmer';

/** The client in the form. A new client has no record yet. */
export type EditedClient =
  | { type: 'holding'; record: Holding | undefined }
  | { type: 'company'; record: Company | undefined }
  | { type: 'farmer'; record: Farmer | undefined };

/** What the form saves. */
export type ClientDraft =
  | { type: 'holding'; draft: Draft<Holding> }
  | { type: 'company'; draft: Draft<Company> }
  | { type: 'farmer'; draft: Draft<Farmer> };

/** Text as the user typed it. `''` is an empty field, or a company without a holding. */
export interface ClientFormValues {
  name: string;
  taxId: string;
  cnp: string;
  county: County | '';
  holdingId: string;
}

export const EMPTY_CLIENT_FORM: ClientFormValues = {
  name: '',
  taxId: '',
  cnp: '',
  county: '',
  holdingId: '',
};

export function toClientForm({ type, record }: EditedClient): ClientFormValues {
  if (!record) return EMPTY_CLIENT_FORM;
  switch (type) {
    case 'holding':
      return { ...EMPTY_CLIENT_FORM, name: record.name };
    case 'company': {
      const { name, taxId, county, holdingId } = record;
      return { ...EMPTY_CLIENT_FORM, name, taxId, county, holdingId: holdingId ?? '' };
    }
    case 'farmer': {
      const { name, cnp, county } = record;
      return { ...EMPTY_CLIENT_FORM, name, cnp, county };
    }
  }
}

/** The keys of the messages under `form.errors` in the texts. */
export interface ClientFormErrors {
  name?: 'nameMissing' | 'nameTaken';
  taxId?: 'taxIdMissing' | 'taxIdTaken';
  cnp?: 'cnpMissing' | 'cnpTaken';
  county?: 'countyMissing';
}

export interface ClientFormCheck {
  errors: ClientFormErrors;
  /** `null` while there is an error. */
  client: ClientDraft | null;
}

// `store/slices/clients.ts` has the same two rules; a feature cannot import them from there.
const comparable = (text: string) => text.trim().toLowerCase();
/** "RO" in front of a CUI makes no difference. */
const comparableTaxId = (text: string) => comparable(text).replace(/^ro\s*/, '');

/** `id` is the client that is being edited, or `undefined` for a new one. */
export function checkClientForm(
  type: ClientType,
  id: string | undefined,
  values: ClientFormValues,
  { holdings, companies, farmers }: Pick<ScopedData, 'holdings' | 'companies' | 'farmers'>,
): ClientFormCheck {
  const { county } = values;
  const name = values.name.trim();
  const taxId = values.taxId.trim();
  const cnp = values.cnp.trim();
  const isOther = (record: { id: string }) => record.id !== id;
  // Two farmers can have the same name.
  const uniqueNames = { holding: holdings, company: companies, farmer: [] }[type];

  const errors: ClientFormErrors = {};
  if (!name) errors.name = 'nameMissing';
  else if (uniqueNames.filter(isOther).some((c) => comparable(c.name) === comparable(name))) {
    errors.name = 'nameTaken';
  }
  if (type === 'company') {
    const key = comparableTaxId(taxId);
    // The key, because "RO" alone is no CUI.
    if (!key) errors.taxId = 'taxIdMissing';
    else if (companies.filter(isOther).some((c) => comparableTaxId(c.taxId) === key)) {
      errors.taxId = 'taxIdTaken';
    }
  }
  if (type === 'farmer') {
    if (!cnp) errors.cnp = 'cnpMissing';
    else if (farmers.filter(isOther).some((f) => comparable(f.cnp) === comparable(cnp))) {
      errors.cnp = 'cnpTaken';
    }
  }
  if (type !== 'holding' && !county) errors.county = 'countyMissing';

  const valid = Object.keys(errors).length === 0;
  const named = { ...(id !== undefined && { id }), name };
  if (valid && type === 'holding') return { errors, client: { type, draft: named } };
  if (valid && type === 'company' && county) {
    const holdingId = values.holdingId || null;
    return { errors, client: { type, draft: { ...named, taxId, county, holdingId } } };
  }
  if (valid && type === 'farmer' && county) {
    return { errors, client: { type, draft: { ...named, cnp, county } } };
  }
  return { errors, client: null };
}
