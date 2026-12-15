import type { ComponentProps } from 'react';
import type { IsoDate } from '@/domain/types';
import { Field, type FieldOwned, type FieldProps } from './Field';

/** An empty or incomplete date gives `''`. */
type DateFieldProps = FieldProps<IsoDate> & Omit<ComponentProps<'input'>, FieldOwned | 'type'>;

/** The browser's language, not the page, decides how the field shows the date. */
export function DateField({ label, error, value, onValueChange, ...input }: DateFieldProps) {
  return (
    <Field label={label} error={error}>
      {(control) => (
        <input
          {...input}
          {...control}
          type="date"
          value={value}
          onChange={(event) => {
            onValueChange(event.target.value);
          }}
        />
      )}
    </Field>
  );
}
