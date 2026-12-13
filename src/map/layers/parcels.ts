import { currentCrop, effectiveGeometry } from '@/domain/parcel';
import type { Crop, Parcel } from '@/domain/types';
import type { PolygonLayer } from '../adapter';
import { PARCEL_LEGEND, parcelStyle } from './cropStyle';

export function parcelsLayer(parcels: Parcel[], crops: Crop[], visible: boolean): PolygonLayer {
  return {
    id: 'parcels',
    features: parcels.map((parcel) => ({
      id: parcel.id,
      geometry: effectiveGeometry(parcel),
      style: parcelStyle(currentCrop(crops, parcel.id)?.type),
    })),
    visible,
    interactive: true,
    dashed: false,
    legend: PARCEL_LEGEND,
  };
}
