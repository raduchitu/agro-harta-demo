import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Field, type FieldOwned, type FieldProps } from './Field';

interface SelectFieldProps<T extends string>
  extends FieldProps<T | ''>, Omit<ComponentProps<'select'>, FieldOwned | 'multiple'> {
  options: readonly { value: T; label: string }[];
  /** The first option, with the value `''`: "Alege" unless another text fits better. */
  emptyLabel?: string;
}

export function SelectField<T extends string>({
  label,
  error,
  value,
  onValueChange,
  options,
  emptyLabel,
  ...select
}: SelectFieldProps<T>) {
  const { t } = useTranslation();
  return (
    <Field label={label} error={error}>
      {(control) => (
        <select
          {...select}
          {...control}
          value={value}
          onChange={(event) => {
            const chosen = options.find((option) => option.value === event.target.value);
            onValueChange(chosen?.value ?? '');
          }}
        >
          <option value="">{emptyLabel ?? t('choose')}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
