/** The check of a typed APIA code, without React. */
import { correctedRoCode } from '@/domain/roCode';
import type { RoIdentifier } from '@/domain/types';

/** `error` is the key of a message under `ro.errors` in the texts. */
export type RoCodeCheck =
  { code: string; error: null } | { code: null; error: 'invalid' | 'taken' };

/** `others` are the RO identifiers that must not have the code. */
export function checkRoCode(
  typed: string,
  others: readonly Pick<RoIdentifier, 'code'>[],
): RoCodeCheck {
  const code = correctedRoCode(typed);
  if (code === null) return { code: null, error: 'invalid' };
  if (others.some((ro) => ro.code === code)) return { code: null, error: 'taken' };
  return { code, error: null };
}
