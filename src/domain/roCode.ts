/** The one rule for an APIA code, which the code calls an RO identifier (AD-14). */
import type { Parcel, ShpImport } from './types';

const RO_CODE = /^RO\d{9,}$/;

/** The code in capital letters without outer spaces, or `null` when its format is wrong. */
export function correctedRoCode(typed: string): string | null {
  const code = typed.trim().toUpperCase();
  return RO_CODE.test(code) ? code : null;
}

interface RoIdentifierUses {
  imports: readonly Pick<ShpImport, 'roIdentifierId'>[];
  parcels: readonly Pick<Parcel, 'roIdentifierId'>[];
}

/** Whether an import or a parcel has this RO identifier. Its code can then no longer change. */
export function isRoIdentifierUsed({ imports, parcels }: RoIdentifierUses, id: string): boolean {
  return [...imports, ...parcels].some(({ roIdentifierId }) => roIdentifierId === id);
}
