import { useId, type ReactNode } from 'react';

/** What every form field takes. Each field passes all other native attributes to its control. */
export interface FieldProps<T extends string> {
  label: string;
  /** Shown beside the field, which is then marked as invalid. */
  error?: string | undefined;
  value: T;
  onValueChange: (value: T) => void;
}

/** The attributes that a field sets by itself. */
export type FieldOwned =
  'value' | 'defaultValue' | 'onChange' | 'className' | 'children' | keyof ControlProps;

interface ControlProps {
  id: string;
  className: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

interface FieldLayoutProps {
  label: string;
  error: string | undefined;
  children: (control: ControlProps) => ReactNode;
}

/** The label above a control and the error below it. Only for the fields in this folder. */
export function Field({ label, error, children }: FieldLayoutProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="space-y-1 text-sm">
      <label htmlFor={id} className="block font-medium text-stone-700">
        {label}
      </label>
      {/* `focus-within`, because the calendar button of a date field takes the focus for itself. */}
      {children({
        id,
        className: `block w-full rounded border bg-white px-2 py-1.5 text-stone-800 focus-within:outline-2 focus-within:outline-green-700 disabled:bg-stone-100 disabled:text-stone-500 ${
          error ? 'border-red-700' : 'border-stone-300'
        }`,
        'aria-invalid': Boolean(error),
        'aria-describedby': error ? errorId : undefined,
      })}
      {error && (
        <p id={errorId} className="text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
