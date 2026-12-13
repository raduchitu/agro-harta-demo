import type { CropType } from '@/domain/types';
import type { LegendItem, PolygonStyle } from '../adapter';

/** Magenta outline, visible on both base maps and free in the block and insurance colours. */
export const PARCEL_STYLE: PolygonStyle = {
  fill: '#16a34a',
  fillOpacity: 0.35,
  stroke: '#f21bd8',
  strokeWidth: 1.5,
};

/** The legend of the parcel layer. */
export const PARCEL_LEGEND: LegendItem[] = [
  { label: 'mapExplorer:layers.parcels', style: PARCEL_STYLE },
];

// TODO(2.2): one colour per crop type, each with an entry in PARCEL_LEGEND.
export function parcelStyle(_crop: CropType | undefined): PolygonStyle {
  return PARCEL_STYLE;
}
