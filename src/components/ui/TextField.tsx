import type { ChangeEvent, ComponentProps } from 'react';
import { Field, type FieldOwned, type FieldProps } from './Field';

interface SingleLineProps extends Omit<ComponentProps<'input'>, FieldOwned> {
  multiline?: false;
}

interface MultiLineProps extends Omit<ComponentProps<'textarea'>, FieldOwned> {
  multiline: true;
}

type TextFieldProps = FieldProps<string> & (SingleLineProps | MultiLineProps);

/** For a decimal number, pass `inputMode="decimal"` and read the text with `parseDecimal`. */
export function TextField({
  label,
  error,
  value,
  onValueChange,
  multiline = false,
  ...native
}: TextFieldProps) {
  const onChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    onValueChange(event.target.value);
  };
  // The casts repeat what the props type says: TypeScript cannot narrow the rest by `multiline`.
  return (
    <Field label={label} error={error}>
      {(control) =>
        multiline ? (
          <textarea
            rows={3}
            {...(native as ComponentProps<'textarea'>)}
            {...control}
            value={value}
            onChange={onChange}
          />
        ) : (
          <input
            type="text"
            {...(native as ComponentProps<'input'>)}
            {...control}
            value={value}
            onChange={onChange}
          />
        )
      }
    </Field>
  );
}
