import type { ReactNode } from 'react';

const KIND_STYLE = {
  info: 'border-stone-300 bg-stone-50 text-stone-800',
  success: 'border-green-300 bg-green-50 text-green-900',
  warning: 'border-amber-300 bg-amber-50 text-amber-900',
  error: 'border-red-300 bg-red-50 text-red-900',
};

interface MessageProps {
  kind: keyof typeof KIND_STYLE;
  children: ReactNode;
}

/** A message about a whole form or file. An error interrupts a screen reader, the others wait. */
export function Message({ kind, children }: MessageProps) {
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`rounded border px-3 py-2 text-sm ${KIND_STYLE[kind]}`}
    >
      {children}
    </div>
  );
}
