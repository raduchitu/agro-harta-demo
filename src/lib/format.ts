/** Shown in place of a missing value. */
export const NO_VALUE = '–';

const HECTARES = new Intl.NumberFormat('ro-RO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Two decimals in the Romanian style, without the unit: `30,90`. */
export function formatHectares(areaHa: number): string {
  return HECTARES.format(areaHa);
}
