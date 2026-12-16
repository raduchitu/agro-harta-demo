import { useMemo } from 'react';
import type { AreaGeometry } from '@/domain/types';
import { areaDiff, type AreaDiff } from '@/gis/areaDiff';
import { useScopedData } from '@/store';
import { shapeProblem } from './boundaryShape';
import { useComparisonStore } from './comparisonStore';

interface Comparison {
  original: AreaGeometry;
  /** `null` while the draft has a shape that cannot be saved. */
  diff: AreaDiff | null;
}

/**
 * The imported boundary of the selected parcel against the draft, or against the saved boundary
 * without an open edit. `null` when there is neither.
 */
export function useComparison(parcelId: string | null): Comparison | null {
  const parcel = useScopedData().parcels.find(({ id }) => id === parcelId);
  const draft = useComparisonStore(({ openEdit }) => openEdit?.draft);
  return useMemo(() => {
    const edited = draft ?? parcel?.geometryModified;
    if (!parcel || !edited) return null;
    const original = parcel.geometryOriginal;
    const impossible = draft !== undefined && shapeProblem(draft) !== null;
    return { original, diff: impossible ? null : areaDiff(original, edited) };
  }, [parcel, draft]);
}
