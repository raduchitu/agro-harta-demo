/**
 * The whole store contract. Frozen after Phase 1: each epic implements the actions of its own
 * slice file and changes nothing here without a coordinated story (AD-1).
 */
import type { StateCreator } from 'zustand';
import type { ParsedParcel } from '@/gis/shpImport';
import type {
  AreaGeometry,
  Company,
  County,
  CoverageStatus,
  Crop,
  CropType,
  CrsSource,
  DemoData,
  Farmer,
  Holding,
  InsurancePolicy,
  Observation,
  OwnerRef,
  Parcel,
  Permission,
  RoIdentifier,
  Treatment,
} from '@/domain/types';

/** A new record has no id; the action creates it. */
export type Draft<T extends { id: string }> = Omit<T, 'id'> & { id?: string };

export type LayerId = 'physicalBlocks' | 'parcels' | 'insurance';

/** Tree or filter selection that narrows the visible parcels. */
export type ClientFilter =
  { kind: 'holding'; id: string } | { kind: 'roIdentifier'; id: string } | OwnerRef;

/**
 * Filters of the parcel table, the dashboard and the insurance screen. They never narrow the map.
 * `null` means "all". County, crop and provider are shared by the three screens; the other fields
 * belong to the screens named beside them.
 */
export interface ParcelFilters {
  /** Parcel table only. */
  search: string;
  county: County | null;
  crop: CropType | null;
  /** Matches the provider of the parcel's policy, in force or expired. */
  provider: string | null;
  /** Parcel table only: the three statuses of the map. */
  status: CoverageStatus | null;
  /** Insurance screen and dashboard: whether a policy insures part of the parcel today. */
  insurance: 'insured' | 'uninsured' | null;
}

/** The forms of the selected parcel that can hold unsaved input. */
export type ParcelFormId = 'crop' | 'treatment' | 'observation' | 'policy';

// Phase 1, E01
export interface SessionSlice {
  currentUserId: string;
  switchUser(userId: string): void;
  resetDemoData(): void;
}

// Phase 1, E01
export interface UiSlice {
  selectedParcelId: string | null;
  selectedBlockId: string | null;
  clientFilter: ClientFilter | null;
  parcelFilters: ParcelFilters;
  visibleLayers: Record<LayerId, boolean>;
  /**
   * While it is true, `app/` locks the table, the client tree, the layer toggles and the account
   * menu, and asks before another screen opens. The boundary editor sets it.
   */
  boundaryEditOpen: boolean;
  /** Forms with input that differs from the saved record. They report through `useUnsavedForm`. */
  unsavedForms: ParcelFormId[];
  /** Held back until the user answers the question about unsaved input. */
  waitingAction: (() => void) | null;
  selectParcel(parcelId: string | null): void;
  selectBlock(blockId: string | null): void;
  /** Asks first if the filter takes away the selected parcel and its unsaved input. */
  setClientFilter(filter: ClientFilter | null): void;
  /** Changes the given filters and keeps the others. */
  setParcelFilters(filters: Partial<ParcelFilters>): void;
  /** Asks first if hiding the parcels discards unsaved input. */
  setLayerVisible(layer: LayerId, visible: boolean): void;
  setBoundaryEditOpen(open: boolean): void;
  setFormUnsaved(form: ParcelFormId, unsaved: boolean): void;
  /**
   * Runs `action`, which leaves `nextParcelId` selected. Asks first if that discards input.
   * `selectParcel` and `selectBlock` do not ask, so their callers wrap the whole action in this.
   */
  askBeforeDiscard(nextParcelId: string | null, action: () => void): void;
  /** `true` discards the input and runs the waiting action; `false` drops the action. */
  answerDiscard(discard: boolean): void;
}

// Phase 2, E02
export interface RecordsSlice {
  saveCrop(crop: Draft<Crop>): void;
  saveTreatment(treatment: Draft<Treatment>): void;
  deleteTreatment(treatmentId: string): void;
  /** The action sets the author and the date. */
  addObservation(observation: Pick<Observation, 'parcelId' | 'text' | 'labels'>): void;
}

// Phase 2, E02
export interface InsuranceSlice {
  savePolicy(policy: Draft<InsurancePolicy>): void;
  deletePolicy(policyId: string): void;
}

// Phase 3, E03
export interface GeometrySlice {
  saveBoundary(parcelId: string, geometry: AreaGeometry): void;
  /** Sets `geometryModified` back to `null`. */
  resetBoundary(parcelId: string): void;
}

// Phase 4, E04. Save actions return the record id, so a form can select the new record.
export interface ClientsSlice {
  saveHolding(holding: Draft<Holding>): string;
  saveCompany(company: Draft<Company>): string;
  saveFarmer(farmer: Draft<Farmer>): string;
  addRoIdentifier(roIdentifier: Draft<RoIdentifier>): string;
  /** Replaces the code of an RO identifier that no import and no parcel uses. */
  correctRoIdentifier(roIdentifierId: string, code: string): void;
  updateUserAccess(
    userId: string,
    access: { permissions: Permission[]; scope: 'all' | OwnerRef[] },
  ): void;
}

/** The preview resolves the number, the location and the crop (AD-13). */
export type ImportParcel = ParsedParcel &
  Pick<Parcel, 'number' | 'county' | 'locality'> & {
    /** `null` when the file gives no crop that the application knows. */
    crop: Pick<Crop, 'type' | 'seasonYear' | 'cultivatedAreaHa'> | null;
  };

export interface ImportRequest {
  roIdentifierId: string;
  fileName: string;
  crsSource: CrsSource;
  warnings: string[];
  parcels: ImportParcel[];
}

// Phase 4, E04
export interface ImportsSlice {
  /** Adds the import record and its parcels together. Returns the import id. */
  confirmImport(request: ImportRequest): string;
}

export interface AppState
  extends
    SessionSlice,
    UiSlice,
    RecordsSlice,
    InsuranceSlice,
    GeometrySlice,
    ClientsSlice,
    ImportsSlice {
  data: DemoData;
}

export type SliceCreator<T> = StateCreator<AppState, [['zustand/persist', unknown]], [], T>;
