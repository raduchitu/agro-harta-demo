/** Deterministic demo data (AD-9). Every name is invented and marked "(demo)". */
import type {
  Company,
  Crop,
  CropType,
  DemoData,
  Farmer,
  Holding,
  InsurancePolicy,
  IsoDate,
  Observation,
  Parcel,
  RoIdentifier,
  ShpImport,
  Treatment,
  TreatmentCategory,
  User,
} from '@/domain/types';
import { DEFAULT_PERMISSIONS } from '@/auth/permissions';
import { areaHa } from '@/gis/area';
import { buildBlocks, quadToPolygon, splitBlock } from './blocks';
import { createRandom, type Random } from './random';

export const DEFAULT_SEED = 2026;

export interface SeedOptions {
  seed?: number;
  /** Policies, treatments and crop seasons are dated relative to this day. */
  referenceDate: IsoDate;
}

const HOLDINGS: Holding[] = [
  { id: 'holding-01', name: 'Agro Group Câmpia (demo)' },
  { id: 'holding-02', name: 'Dobrogea Agri Holding (demo)' },
];

const COMPANIES: Company[] = [
  {
    id: 'company-01',
    name: 'Agro Farm SRL (demo)',
    taxId: 'DEMO-0001',
    county: 'Ialomița',
    holdingId: 'holding-01',
  },
  {
    id: 'company-02',
    name: 'Green Fields SRL (demo)',
    taxId: 'DEMO-0002',
    county: 'Călărași',
    holdingId: 'holding-01',
  },
  {
    id: 'company-03',
    name: 'Terra Dobrogea SRL (demo)',
    taxId: 'DEMO-0003',
    county: 'Constanța',
    holdingId: 'holding-02',
  },
  {
    id: 'company-04',
    name: 'Teleorman Cereale SRL (demo)',
    taxId: 'DEMO-0004',
    county: 'Teleorman',
    holdingId: null,
  },
];

const FARMERS: Farmer[] = [
  { id: 'farmer-01', name: 'Ion Popescu (demo)', cnp: 'DEMO-1001', county: 'Ialomița' },
  { id: 'farmer-02', name: 'Maria Ionescu (demo)', cnp: 'DEMO-1002', county: 'Ilfov' },
  { id: 'farmer-03', name: 'Vasile Dumitru (demo)', cnp: 'DEMO-1003', county: 'Teleorman' },
];

const RO_IDENTIFIERS: RoIdentifier[] = [
  { id: 'ro-01', code: 'RO900000001', owner: { kind: 'company', id: 'company-01' } },
  { id: 'ro-03', code: 'RO900000003', owner: { kind: 'company', id: 'company-02' } },
  { id: 'ro-04', code: 'RO900000004', owner: { kind: 'company', id: 'company-03' } },
  { id: 'ro-05', code: 'RO900000005', owner: { kind: 'company', id: 'company-04' } },
  { id: 'ro-06', code: 'RO900000006', owner: { kind: 'farmer', id: 'farmer-01' } },
  { id: 'ro-07', code: 'RO900000007', owner: { kind: 'farmer', id: 'farmer-02' } },
  { id: 'ro-08', code: 'RO900000008', owner: { kind: 'farmer', id: 'farmer-03' } },
];

/** The demo imports, oldest first. Only RO900000001 has two. */
const IMPORTS: Pick<ShpImport, 'id' | 'roIdentifierId' | 'fileName'>[] = [
  { id: 'import-ro-01', roIdentifierId: 'ro-01', fileName: 'parcele_RO900000001_demo.zip' },
  { id: 'import-ro-02', roIdentifierId: 'ro-01', fileName: 'parcele_RO900000001_2_demo.zip' },
  { id: 'import-ro-03', roIdentifierId: 'ro-03', fileName: 'parcele_RO900000003_demo.zip' },
  { id: 'import-ro-04', roIdentifierId: 'ro-04', fileName: 'parcele_RO900000004_demo.zip' },
  { id: 'import-ro-05', roIdentifierId: 'ro-05', fileName: 'parcele_RO900000005_demo.zip' },
  { id: 'import-ro-06', roIdentifierId: 'ro-06', fileName: 'parcele_RO900000006_demo.zip' },
  { id: 'import-ro-07', roIdentifierId: 'ro-07', fileName: 'parcele_RO900000007_demo.zip' },
  { id: 'import-ro-08', roIdentifierId: 'ro-08', fileName: 'parcele_RO900000008_demo.zip' },
];

const USERS: User[] = [
  {
    id: 'user-admin',
    name: 'Ana Broker (demo)',
    role: 'admin',
    permissions: DEFAULT_PERMISSIONS.admin,
    scope: 'all',
  },
  {
    id: 'user-company',
    name: 'Mihai Agro Farm (demo)',
    role: 'companyUser',
    permissions: DEFAULT_PERMISSIONS.companyUser,
    scope: [{ kind: 'company', id: 'company-01' }],
  },
  {
    id: 'user-farmer',
    name: 'Ion Popescu (demo)',
    role: 'farmer',
    permissions: DEFAULT_PERMISSIONS.farmer,
    scope: [{ kind: 'farmer', id: 'farmer-01' }],
  },
];

/**
 * The import of each strip of a block, west to east. Blocks IL-0001 and TR-0001 are shared by two
 * clients, so a role switch visibly removes neighbouring parcels.
 * Blocks missing here stay empty; `sampleShp.ts` uses them for the import demo.
 */
const STRIPS: Record<string, string[]> = {
  'IL-0001': ['import-ro-01', 'import-ro-01', 'import-ro-01', 'import-ro-06', 'import-ro-06'],
  'IL-0002': ['import-ro-01', 'import-ro-01', 'import-ro-01'],
  'IL-0003': ['import-ro-06', 'import-ro-06'],
  'CL-0001': ['import-ro-02', 'import-ro-02', 'import-ro-02', 'import-ro-02'],
  'CL-0002': ['import-ro-03', 'import-ro-03', 'import-ro-03'],
  'CL-0003': ['import-ro-03', 'import-ro-03', 'import-ro-03'],
  'CT-0001': ['import-ro-04', 'import-ro-04', 'import-ro-04', 'import-ro-04'],
  'CT-0002': ['import-ro-04', 'import-ro-04', 'import-ro-04'],
  'TR-0001': ['import-ro-05', 'import-ro-05', 'import-ro-05', 'import-ro-08', 'import-ro-08'],
  'TR-0002': ['import-ro-05', 'import-ro-05', 'import-ro-05'],
  'IF-0001': ['import-ro-07', 'import-ro-07', 'import-ro-07'],
  'IF-0002': ['import-ro-07', 'import-ro-07'],
};

/**
 * Not `CROP_TYPES`: a longer list changes every random pick after it, and a policy must not
 * insure uncultivated land.
 */
const DEMO_CROPS = [
  'wheat',
  'corn',
  'sunflower',
  'rapeseed',
  'barley',
  'soybean',
  'alfalfa',
] as const satisfies readonly CropType[];

const PROVIDERS = ['Asigurări Câmpia (demo)', 'AgroProtect (demo)', 'Holda Asig (demo)'] as const;
const PRODUCTS = ['Grindină și furtună', 'Multirisc culturi', 'Secetă și îngheț'] as const;

const TREATMENTS: readonly [name: string, category: TreatmentCategory, dosage: string][] = [
  ['Azotat de amoniu', 'fertilizer', '200 kg/ha'],
  ['Îngrășământ complex NPK', 'fertilizer', '250 kg/ha'],
  ['Erbicid preemergent', 'herbicide', '1,5 l/ha'],
  ['Fungicid foliar', 'fungicide', '0,8 l/ha'],
  ['Insecticid', 'insecticide', '0,2 l/ha'],
];

const OBSERVATIONS = [
  'Răsărire uniformă, fără goluri.',
  'Băltire în colțul de nord-est după ploaie.',
  'Urme de mistreți pe marginea dinspre pădure.',
  'Îmburuienare redusă, de reverificat peste două săptămâni.',
] as const;

/** Repeats across parcels, so every status appears for most clients. */
const POLICY_PATTERN = [
  'full',
  'none',
  'full',
  'partial',
  'full',
  'none',
  'expiring',
  'full',
  'expired',
] as const;

const MS_PER_DAY = 86_400_000;

function addDays(date: IsoDate, days: number): IsoDate {
  return new Date(Date.parse(date) + days * MS_PER_DAY).toISOString().slice(0, 10);
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function buildPolicy(
  parcel: Parcel,
  index: number,
  crop: Crop,
  referenceDate: IsoDate,
  random: Random,
): InsurancePolicy | null {
  const kind = POLICY_PATTERN[index % POLICY_PATTERN.length];
  if (kind === 'none') return null;
  const parcelAreaHa = areaHa(parcel.geometryOriginal);
  const insuredAreaHa = round2(kind === 'partial' ? parcelAreaHa * 0.6 : parcelAreaHa);
  const daysLeft = { full: 200, partial: 200, expiring: 14, expired: -20 }[kind ?? 'full'];
  const endsOn = addDays(referenceDate, daysLeft);
  return {
    id: `policy-${parcel.id}`,
    parcelId: parcel.id,
    policyNumber: `DEMO-${String(index + 1).padStart(5, '0')}`,
    provider: random.pick(PROVIDERS),
    product: random.pick(PRODUCTS),
    insuredAreaHa,
    insuredCrop: crop.type,
    insuredAmountRon: Math.round(insuredAreaHa * random.between(4500, 7500)),
    startsOn: addDays(endsOn, -365),
    endsOn,
  };
}

export function generateSeed({ seed = DEFAULT_SEED, referenceDate }: SeedOptions): DemoData {
  const random = createRandom(seed);
  const blocks = buildBlocks(random);
  const seasonYear = Number(referenceDate.slice(0, 4));

  const imports: ShpImport[] = IMPORTS.map((file, index) => ({
    ...file,
    importedAt: `${addDays(referenceDate, -60 + index * 5)}T09:00:00.000Z`,
    importedByUserId: file.id === 'import-ro-02' ? 'user-company' : 'user-admin',
    crsSource: 'prj',
    warnings: [],
  }));

  const parcels: Parcel[] = [];
  for (const block of blocks) {
    const strips = STRIPS[block.id] ?? [];
    splitBlock(block, strips.length).forEach((quad, index) => {
      const file = IMPORTS.find(({ id }) => id === strips[index]);
      const ro = RO_IDENTIFIERS.find(({ id }) => id === file?.roIdentifierId);
      if (!file || !ro) throw new Error(`Unknown import for block ${block.id}`);
      const geometry = quadToPolygon(quad);
      const number = String(parcels.length + 1).padStart(3, '0');
      parcels.push({
        id: `parcel-${number}`,
        number,
        roIdentifierId: ro.id,
        importId: file.id,
        county: block.county,
        locality: block.locality,
        geometryOriginal: geometry,
        geometryModified: null,
        originalAttributes: {
          NR_PARC: number,
          COD_RO: ro.code,
          BLOC_FIZ: block.id,
          JUDET: block.county,
          LOCALIT: block.locality,
          SUPRAF_HA: round2(areaHa(geometry)),
        },
      });
    });
  }

  const crops: Crop[] = [];
  const treatments: Treatment[] = [];
  const observations: Observation[] = [];
  const policies: InsurancePolicy[] = [];

  parcels.forEach((parcel, index) => {
    const cultivatedAreaHa = round2(areaHa(parcel.geometryOriginal));
    const addCrop = (year: number): Crop => {
      const crop: Crop = {
        id: `crop-${parcel.id}-${year}`,
        parcelId: parcel.id,
        type: random.pick(DEMO_CROPS),
        seasonYear: year,
        kind: 'main',
        cultivatedAreaHa,
        notes: '',
      };
      crops.push(crop);
      return crop;
    };
    addCrop(seasonYear - 1);
    const crop = addCrop(seasonYear);

    // Two treatments on every second parcel, an observation on every third.
    if (index % 2 === 0) {
      [0, 1].forEach((offset) => {
        const [name, category, dosage] = TREATMENTS[(index + offset) % TREATMENTS.length] ?? [
          'Tratament',
          'other',
          '',
        ];
        treatments.push({
          id: `treatment-${parcel.id}-${offset + 1}`,
          parcelId: parcel.id,
          name,
          category,
          appliedOn: addDays(referenceDate, -Math.round(random.between(10, 150))),
          dosage,
          notes: '',
        });
      });
    }
    if (index % 3 === 0) {
      observations.push({
        id: `observation-${parcel.id}`,
        parcelId: parcel.id,
        text: random.pick(OBSERVATIONS),
        recordedOn: addDays(referenceDate, -Math.round(random.between(1, 40))),
        authorUserId: 'user-admin',
        labels: ['teren'],
      });
    }
    const policy = buildPolicy(parcel, index, crop, referenceDate, random);
    if (policy) policies.push(policy);
  });

  // Copies, so the store never shares objects with the constants above.
  return structuredClone({
    holdings: HOLDINGS,
    companies: COMPANIES,
    farmers: FARMERS,
    roIdentifiers: RO_IDENTIFIERS,
    imports,
    parcels,
    physicalBlocks: blocks.map(({ id, locality, county, quad }) => ({
      id,
      locality,
      county,
      geometry: quadToPolygon(quad),
    })),
    crops,
    treatments,
    observations,
    policies,
    users: USERS,
  });
}
