/** The check of a typed RO code, without React. */
import type { RoIdentifier } from '@/domain/types';

const RO_CODE = /^RO\d{9}$/;

/** `error` is the key of a message under `ro.errors` in the texts. */
export type RoCodeCheck =
  { code: string; error: null } | { code: null; error: 'invalid' | 'taken' };

export function checkRoCode(
  typed: string,
  roIdentifiers: readonly Pick<RoIdentifier, 'code'>[],
): RoCodeCheck {
  // `store/slices/clients.ts` corrects the typing in the same way; a feature cannot import it.
  const code = typed.trim().toUpperCase();
  if (!RO_CODE.test(code)) return { code: null, error: 'invalid' };
  if (roIdentifiers.some((ro) => ro.code === code)) return { code: null, error: 'taken' };
  return { code, error: null };
}
