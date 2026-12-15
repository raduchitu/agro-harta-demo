import { currentCrop, effectiveGeometry } from '@/domain/parcel';
import type { Crop, Parcel } from '@/domain/types';
import type { PolygonLayer } from '../adapter';
import { cropLegend, parcelStyle } from './cropStyle';
import { SELECTION_HIGHLIGHT } from './highlight';

export function parcelsLayer(parcels: Parcel[], crops: Crop[], visible: boolean): PolygonLayer {
  // The fills and the legend use the same result, so they cannot disagree.
  const currentCrops = parcels.map(({ id }) => currentCrop(crops, id)?.type);
  return {
    id: 'parcels',
    features: parcels.map((parcel, index) => ({
      id: parcel.id,
      geometry: effectiveGeometry(parcel),
      style: parcelStyle(currentCrops[index]),
    })),
    visible,
    interactive: true,
    dashed: false,
    highlight: SELECTION_HIGHLIGHT,
    legend: cropLegend(currentCrops),
  };
}
