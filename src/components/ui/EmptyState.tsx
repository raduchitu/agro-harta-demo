import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  text?: string;
  /** For example the planned phase. */
  badge?: string;
  children?: ReactNode;
}

export function EmptyState({ title, text, badge, children }: EmptyStateProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
      <p className="font-medium text-stone-700">{title}</p>
      {text && <p className="max-w-md text-sm text-stone-500">{text}</p>}
      {children}
      {badge && (
        <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800">
          {badge}
        </span>
      )}
    </div>
  );
}
