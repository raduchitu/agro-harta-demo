import type { ComponentProps } from 'react';

const VARIANT_STYLE = {
  primary: 'border-green-700 bg-green-700 text-white enabled:hover:bg-green-800',
  secondary: 'border-stone-300 bg-white text-stone-800 enabled:hover:bg-stone-100',
  danger: 'border-red-700 bg-red-700 text-white enabled:hover:bg-red-800',
};

interface ButtonProps extends ComponentProps<'button'> {
  /** `primary` saves, `danger` destroys data. */
  variant?: keyof typeof VARIANT_STYLE;
}

/** Give it `type="submit"` in a form; otherwise it does not submit. */
export function Button({ variant = 'secondary', className = '', ...button }: ButtonProps) {
  return (
    <button
      type="button"
      className={`rounded border px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_STYLE[variant]} ${className}`}
      {...button}
    />
  );
}
