/** Demo data as browsers stored it before story 4.7, when a client could have two APIA codes. */
import type { DemoData } from '@/domain/types';

const SECOND = { id: 'ro-02', code: 'RO900000002' };
const SECOND_IMPORT = 'import-ro-02';

/** Gives "Agro Farm SRL (demo)" its second code again, with the import and the four parcels of it. */
export function withTwoCodes(data: DemoData): DemoData {
  const [first, ...others] = data.roIdentifiers;
  if (!first) throw new Error('No RO identifier');
  return {
    ...data,
    roIdentifiers: [first, { ...SECOND, owner: first.owner }, ...others],
    imports: data.imports.map((record) =>
      record.id === SECOND_IMPORT
        ? { ...record, roIdentifierId: SECOND.id, fileName: `parcele_${SECOND.code}_demo.zip` }
        : record,
    ),
    parcels: data.parcels.map((parcel) =>
      parcel.importId === SECOND_IMPORT
        ? {
            ...parcel,
            roIdentifierId: SECOND.id,
            originalAttributes: { ...parcel.originalAttributes, COD_RO: SECOND.code },
          }
        : parcel,
    ),
  };
}
