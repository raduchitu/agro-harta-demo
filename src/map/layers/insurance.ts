import { effectiveGeometry } from '@/domain/parcel';
import type { CoverageStatus, Parcel } from '@/domain/types';
import type { LegendItem, PolygonLayer, PolygonStyle } from '../adapter';
import { PARCEL_OUTLINE } from './cropStyle';
import { SELECTION_HIGHLIGHT } from './highlight';

/** Chosen to stay apart from each other over every crop colour, which shows through the fill. */
const COVERAGE_FILL: Record<CoverageStatus, string> = {
  insured: '#16a34a',
  uninsured: '#b00020',
  attention: '#ffa600',
};

/** The style of a parcel with this coverage status. */
export function coverageStyle(status: CoverageStatus): PolygonStyle {
  return { fill: COVERAGE_FILL[status], fillOpacity: 0.7, ...PARCEL_OUTLINE };
}

/** Always all three, so that the legend also explains a status that no parcel has now. */
const COVERAGE_LEGEND: LegendItem[] = [
  { label: 'common:coverage.insured', style: coverageStyle('insured') },
  { label: 'common:coverage.uninsured', style: coverageStyle('uninsured') },
  { label: 'common:coverage.attention', style: coverageStyle('attention') },
];

export function insuranceLayer(
  parcels: Parcel[],
  statusOf: (parcel: Parcel) => CoverageStatus,
  visible: boolean,
): PolygonLayer {
  return {
    id: 'insurance',
    features: parcels.map((parcel) => ({
      id: parcel.id,
      geometry: effectiveGeometry(parcel),
      style: coverageStyle(statusOf(parcel)),
    })),
    visible,
    interactive: true,
    dashed: false,
    highlight: SELECTION_HIGHLIGHT,
    legend: COVERAGE_LEGEND,
  };
}
