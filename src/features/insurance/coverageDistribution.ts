/** The bars of the two distribution charts of the insurance screen, without React. */
import type { CropType, OwnerRef } from '@/domain/types';
import { coverageFigures } from '@/lib/parcelFigures';
import type { ParcelSummary, ScopedData } from '@/store';
import { compareText } from './insuranceFigures';

/** One bar: unrounded hectares, from `coverageFigures`. */
export interface DistributionBar<T> {
  value: T;
  name: string;
  insuredHa: number;
  uninsuredHa: number;
}

/** Totals are compared rounded to 0,01 ha, the precision of the hectares on the screen. */
const HUNDREDTHS_PER_HA = 100;

const shownTotal = ({ insuredHa, uninsuredHa }: DistributionBar<unknown>): number =>
  Math.round((insuredHa + uninsuredHa) * HUNDREDTHS_PER_HA);

/** Largest total first; equal totals by name. */
function byTotalThenName<T>(a: DistributionBar<T>, b: DistributionBar<T>): number {
  return shownTotal(b) - shownTotal(a) || compareText(a.name, b.name);
}

/** Groups the parcels per key. The first parcel of a key gives the bar its value and name. */
function groupBars<T>(
  summaries: ParcelSummary[],
  barOf: (summary: ParcelSummary) => { key: string; value: T; name: string } | null,
): DistributionBar<T>[] {
  const groups = new Map<string, { value: T; name: string; parcels: ParcelSummary[] }>();
  for (const summary of summaries) {
    const group = barOf(summary);
    if (!group) continue;
    const found = groups.get(group.key) ?? { value: group.value, name: group.name, parcels: [] };
    found.parcels.push(summary);
    groups.set(group.key, found);
  }
  // The shared rule, so that each chart adds up to the figures (AD-11).
  return [...groups.values()].map(({ value, name, parcels }) => ({
    value,
    name,
    ...coverageFigures(parcels),
  }));
}

/**
 * One bar per company and farmer that owns one of these parcels, grouped by the owner's id: two
 * farmers can have the same name. Holdings own no parcel, so they get no bar.
 */
export function clientBars(
  summaries: ParcelSummary[],
  { parcels, roIdentifiers }: Pick<ScopedData, 'parcels' | 'roIdentifiers'>,
): DistributionBar<OwnerRef>[] {
  const roOfParcel = new Map(parcels.map(({ id, roIdentifierId }) => [id, roIdentifierId]));
  const ownerOfRo = new Map(roIdentifiers.map(({ id, owner }) => [id, owner]));
  return groupBars(summaries, (summary) => {
    // A scoped parcel always has its RO identifier in the scope.
    const owner = ownerOfRo.get(roOfParcel.get(summary.id) ?? '');
    if (!owner) return null;
    const { kind, id } = owner;
    return { key: `${kind}:${id}`, value: { kind, id }, name: summary.owner };
  }).sort(byTotalThenName);
}

/** One bar per current crop of these parcels, and a last one for the parcels without a crop. */
export function cropBars(
  summaries: ParcelSummary[],
  cropName: (crop: CropType) => string,
  noCropName: string,
): DistributionBar<CropType | null>[] {
  const bars = groupBars(summaries, ({ crop }) => ({
    key: crop ?? '',
    value: crop,
    name: crop ? cropName(crop) : noCropName,
  }));
  const withCrop = bars.filter(({ value }) => value !== null).sort(byTotalThenName);
  return [...withCrop, ...bars.filter(({ value }) => value === null)];
}
