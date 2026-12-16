import { useTranslation } from 'react-i18next';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { COUNTIES } from '@/domain/counties';
import type { County } from '@/domain/types';

const COUNTY_OPTIONS = COUNTIES.map((county) => ({ value: county, label: county }));

interface MissingLocationProps {
  /** `undefined` while no parcel misses its county. The same for the locality. */
  county: County | '' | undefined;
  locality: string | undefined;
  onCountyChange: (county: County | '') => void;
  onLocalityChange: (locality: string) => void;
}

/** Asks once for what neither the file nor a physical block tells. */
export function MissingLocation({
  county,
  locality,
  onCountyChange,
  onLocalityChange,
}: MissingLocationProps) {
  const { t } = useTranslation('shpImport');
  return (
    <div
      role="group"
      aria-label={t('missingLocation.title')}
      className="space-y-3 rounded border border-stone-300 bg-stone-50 p-3 text-sm text-stone-800"
    >
      <p className="font-medium">{t('missingLocation.title')}</p>
      <p>{t('missingLocation.text')}</p>
      <div className="grid max-w-3xl grid-cols-2 gap-4">
        {county !== undefined && (
          <SelectField
            label={t('county')}
            value={county}
            options={COUNTY_OPTIONS}
            onValueChange={onCountyChange}
          />
        )}
        {locality !== undefined && (
          <TextField label={t('locality')} value={locality} onValueChange={onLocalityChange} />
        )}
      </div>
    </div>
  );
}
