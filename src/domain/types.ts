/**
 * Domain model. Frozen after Phase 1: change it only through a coordinated story.
 *
 * All geometry is GeoJSON in WGS84. Derived values (area, coverage status, owner of a
 * parcel) are calculated, never stored; see AD-7 and AD-8 in the architecture document.
 */
import type { MultiPolygon, Polygon } from 'geojson';
import type { County } from './counties';

export type { County };

/** SHP files may contain multi-part parcels. */
export type AreaGeometry = Polygon | MultiPolygon;

/** Calendar date, `YYYY-MM-DD`. */
export type IsoDate = string;
/** Timestamp in ISO 8601 UTC. */
export type IsoDateTime = string;

// --- Clients ---------------------------------------------------------------

export interface Holding {
  id: string;
  name: string;
}

export interface Company {
  id: string;
  name: string;
  /** Romanian company registration number (CUI). */
  taxId: string;
  county: County;
  /** `null` for an independent company. */
  holdingId: string | null;
}

/** A natural person registered as an independent client. */
export interface Farmer {
  id: string;
  name: string;
  /** Romanian personal identification number (CNP). The demo holds invented codes only. */
  cnp: string;
  county: County;
}

/** The client that holds RO identifiers, and through them parcels. */
export interface OwnerRef {
  kind: 'company' | 'farmer';
  id: string;
}

export interface RoIdentifier {
  id: string;
  /** Registration code, for example `RO100000001`. */
  code: string;
  owner: OwnerRef;
}

// --- Parcels and blocks ----------------------------------------------------

/** How the importer decided the coordinate system of a file (AD-6). */
export type CrsSource = 'prj' | 'assumed-stereo70' | 'unverified-prj';

/** One imported SHP dataset. */
export interface ShpImport {
  id: string;
  roIdentifierId: string;
  fileName: string;
  importedAt: IsoDateTime;
  importedByUserId: string;
  crsSource: CrsSource;
  warnings: string[];
}

export type AttributeValue = string | number | boolean | null;

export interface Parcel {
  id: string;
  /** Parcel number from the source file. Unique only within one import. */
  number: string;
  roIdentifierId: string;
  importId: string;
  county: County;
  locality: string;
  /** Boundary as imported. Never changes (INV-2). */
  geometryOriginal: AreaGeometry;
  /** Boundary edited by a user; `null` when it was never edited. */
  geometryModified: AreaGeometry | null;
  /** Attribute row from the DBF file, as imported. */
  originalAttributes: Record<string, AttributeValue>;
}

export interface PhysicalBlock {
  /** Physical block id shown to the user, for example `IL-0001`. */
  id: string;
  locality: string;
  county: County;
  geometry: Polygon;
}

// --- Parcel records --------------------------------------------------------

export const CROP_TYPES = [
  'wheat',
  'corn',
  'sunflower',
  'rapeseed',
  'barley',
  'soybean',
  'alfalfa',
  'twoRowBarley',
  'fodder',
  'uncultivated',
] as const;
export type CropType = (typeof CROP_TYPES)[number];

/** The main crop of a season, or the second crop grown after it in the same season. */
export const CROP_KINDS = ['main', 'second'] as const;
export type CropKind = (typeof CROP_KINDS)[number];

/** At most one of each kind per parcel and season. `currentCrop` picks the one in use. */
export interface Crop {
  id: string;
  parcelId: string;
  type: CropType;
  /** The harvest year. */
  seasonYear: number;
  kind: CropKind;
  cultivatedAreaHa: number;
  notes: string;
}

export const TREATMENT_CATEGORIES = [
  'fertilizer',
  'herbicide',
  'fungicide',
  'insecticide',
  'other',
] as const;
export type TreatmentCategory = (typeof TREATMENT_CATEGORIES)[number];

export interface Treatment {
  id: string;
  parcelId: string;
  name: string;
  category: TreatmentCategory;
  appliedOn: IsoDate;
  /** Free text, because units differ per product: `2,5 l/ha`. */
  dosage: string;
  notes: string;
}

export interface Observation {
  id: string;
  parcelId: string;
  text: string;
  recordedOn: IsoDate;
  authorUserId: string;
  labels: string[];
}

// --- Insurance -------------------------------------------------------------

/** Calculated by `coverageStatus`, never stored (AD-7). */
export type CoverageStatus = 'insured' | 'uninsured' | 'attention';

/** A parcel has at most one policy record. */
export interface InsurancePolicy {
  id: string;
  parcelId: string;
  policyNumber: string;
  provider: string;
  product: string;
  insuredAreaHa: number;
  insuredCrop: CropType;
  insuredAmountRon: number;
  startsOn: IsoDate;
  endsOn: IsoDate;
}

// --- Users -----------------------------------------------------------------

export const ROLES = ['admin', 'companyUser', 'farmer'] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  'clients.manage',
  'users.manage',
  'shp.import',
  'parcels.editBoundary',
  'parcels.editRecords',
  'insurance.edit',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export interface User {
  id: string;
  name: string;
  role: Role;
  /** Starts from the role defaults; an administrator may change it. */
  permissions: Permission[];
  /** Clients whose data the user can reach. */
  scope: 'all' | OwnerRef[];
}

// --- Tables ----------------------------------------------------------------

/** Every persisted table. The mock generator returns one; the store holds one. */
export interface DemoData {
  holdings: Holding[];
  companies: Company[];
  farmers: Farmer[];
  roIdentifiers: RoIdentifier[];
  imports: ShpImport[];
  parcels: Parcel[];
  physicalBlocks: PhysicalBlock[];
  crops: Crop[];
  treatments: Treatment[];
  observations: Observation[];
  policies: InsurancePolicy[];
  users: User[];
}
