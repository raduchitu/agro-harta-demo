import type { ReactNode } from 'react';

interface PanelSectionProps {
  title: string;
  /** Control beside the title, such as a button that acts on the whole section. */
  action?: ReactNode;
  children: ReactNode;
}

export function PanelSection({ title, action, children }: PanelSectionProps) {
  return (
    <section className="border-b border-stone-200 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold tracking-wide text-stone-500 uppercase">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
