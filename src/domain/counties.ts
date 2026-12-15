/** The 41 counties and Bucharest, by official code, in the alphabetical order of the names. */
const COUNTY_BY_CODE = {
  AB: 'Alba',
  AR: 'Arad',
  AG: 'Argeș',
  BC: 'Bacău',
  BH: 'Bihor',
  BN: 'Bistrița-Năsăud',
  BT: 'Botoșani',
  BV: 'Brașov',
  BR: 'Brăila',
  B: 'București',
  BZ: 'Buzău',
  CS: 'Caraș-Severin',
  CL: 'Călărași',
  CJ: 'Cluj',
  CT: 'Constanța',
  CV: 'Covasna',
  DB: 'Dâmbovița',
  DJ: 'Dolj',
  GL: 'Galați',
  GR: 'Giurgiu',
  GJ: 'Gorj',
  HR: 'Harghita',
  HD: 'Hunedoara',
  IL: 'Ialomița',
  IS: 'Iași',
  IF: 'Ilfov',
  MM: 'Maramureș',
  MH: 'Mehedinți',
  MS: 'Mureș',
  NT: 'Neamț',
  OT: 'Olt',
  PH: 'Prahova',
  SM: 'Satu Mare',
  SJ: 'Sălaj',
  SB: 'Sibiu',
  SV: 'Suceava',
  TR: 'Teleorman',
  TM: 'Timiș',
  TL: 'Tulcea',
  VS: 'Vaslui',
  VL: 'Vâlcea',
  VN: 'Vrancea',
} as const;

/** Records store the name. The code is only a key for reading files (AD-13). */
export type County = (typeof COUNTY_BY_CODE)[keyof typeof COUNTY_BY_CODE];

export const COUNTIES: readonly County[] = Object.values(COUNTY_BY_CODE);

/** The county with this official code, for example `DB`, or `undefined` for any other text. */
export function countyByCode(code: string): County | undefined {
  // `hasOwn`, because the code comes from a file: "constructor" must not find anything.
  return Object.hasOwn(COUNTY_BY_CODE, code)
    ? COUNTY_BY_CODE[code as keyof typeof COUNTY_BY_CODE]
    : undefined;
}
