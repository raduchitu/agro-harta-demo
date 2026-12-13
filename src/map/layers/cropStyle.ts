import type { CropType } from '@/domain/types';
import type { PolygonStyle } from '../adapter';

export const PARCEL_STYLE: PolygonStyle = {
  fill: '#16a34a',
  fillOpacity: 0.35,
  stroke: '#ffffff',
  strokeWidth: 1.5,
};

// TODO(2.2): one colour per crop type, with a legend.
export function parcelStyle(_crop: CropType | undefined): PolygonStyle {
  return PARCEL_STYLE;
}
