import { GeometryTab } from '@/features/boundary-editing/GeometryTab';
import { InsuranceTab } from '@/features/insurance/InsuranceTab';
import { CropsTab } from '@/features/parcel-details/CropsTab';
import { GeneralTab } from '@/features/parcel-details/GeneralTab';
import { ObservationsTab } from '@/features/parcel-details/ObservationsTab';
import type { ParcelTab } from '@/features/parcel-details/ParcelPanel';
import { TreatmentsTab } from '@/features/parcel-details/TreatmentsTab';

/** Combined here because features do not import each other (AD-11). */
export const PARCEL_TABS: ParcelTab[] = [
  { id: 'general', Content: GeneralTab },
  { id: 'crops', Content: CropsTab },
  { id: 'treatments', Content: TreatmentsTab },
  { id: 'observations', Content: ObservationsTab },
  { id: 'geometry', Content: GeometryTab },
  { id: 'insurance', Content: InsuranceTab },
];
