import { useId, type KeyboardEvent, type ReactNode } from 'react';

const STEPS = new Map([
  ['ArrowRight', 1],
  ['ArrowLeft', -1],
]);

interface TabsProps<Id extends string> {
  /** The name of the whole set, for screen readers. */
  label: string;
  tabs: readonly { id: Id; label: string; content: ReactNode }[];
  selected: Id;
  onSelect: (id: Id) => void;
}

/**
 * Every panel stays mounted, so that a half-filled form survives a change of tab. When the tabs
 * show another record, give them a `key` with its id, or the form of the old record stays open.
 */
export function Tabs<Id extends string>({ label, tabs, selected, onSelect }: TabsProps<Id>) {
  const baseId = useId();
  const tabId = (id: Id) => `${baseId}-tab-${id}`;
  const panelId = (id: Id) => `${baseId}-panel-${id}`;

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const step = STEPS.get(event.key);
    // With a modifier key, an arrow belongs to the browser: Alt and left arrow means "Back".
    if (step === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    // After the last tab comes the first, and the other way round.
    const next = tabs.at((index + step) % tabs.length);
    if (!next) return;
    onSelect(next.id);
    document.getElementById(tabId(next.id))?.focus();
  };

  return (
    <div>
      {/* The names wrap, because six of them do not fit beside each other in the right panel. */}
      <div
        role="tablist"
        aria-label={label}
        className="flex flex-wrap gap-x-1 border-b border-stone-200 px-2 pt-1"
      >
        {tabs.map(({ id, label: name }, index) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={tabId(id)}
            aria-selected={id === selected}
            aria-controls={panelId(id)}
            // Tab enters and leaves the set; the arrows move inside it.
            tabIndex={id === selected ? 0 : -1}
            className={`rounded-t border-b-2 px-2 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-green-700 ${
              id === selected
                ? 'border-green-700 text-green-900'
                : 'border-transparent text-stone-600 hover:bg-stone-100'
            }`}
            onClick={() => {
              onSelect(id);
            }}
            onKeyDown={(event) => {
              onKeyDown(event, index);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {tabs.map(({ id, content }) => (
        <div
          key={id}
          role="tabpanel"
          id={panelId(id)}
          aria-labelledby={tabId(id)}
          hidden={id !== selected}
        >
          {content}
        </div>
      ))}
    </div>
  );
}
