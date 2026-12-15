import type { ReactNode } from 'react';

/** Standard frame for every screen except the map. */
export function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col gap-4 overflow-auto p-6">
      <h1 className="text-xl font-semibold text-stone-800">{title}</h1>
      {/* Fills the screen, and grows with taller content; then the whole page scrolls. */}
      <div className="shrink-0 grow rounded-lg border border-stone-200 bg-white">{children}</div>
    </div>
  );
}
