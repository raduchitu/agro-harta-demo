import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useCurrentUser, useDemoUsers, useScopedData, useUi } from '@/store';

/** Simulated sign-in: choosing a demo account changes the role and the visible data. */
export function UserMenu() {
  const { t } = useTranslation();
  const users = useDemoUsers();
  const currentUser = useCurrentUser();
  const { companies, farmers } = useScopedData();
  const switchUser = useUi((state) => state.switchUser);
  const resetDemoData = useUi((state) => state.resetDemoData);
  const boundaryEditOpen = useUi((state) => state.boundaryEditOpen);
  const formsUnsaved = useUi((state) => state.unsavedForms.length > 0);
  const askBeforeDiscard = useUi((state) => state.askBeforeDiscard);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const panelId = useId();

  // The keyboard can leave the menu open and start an edit, which disables only the button.
  useEffect(() => {
    if (boundaryEditOpen) panelRef.current?.hidePopover();
  }, [boundaryEditOpen]);

  const role = t(`role.${currentUser.role}`);
  const scope =
    currentUser.scope === 'all'
      ? t('userMenu.allClients')
      : [...companies, ...farmers].map(({ name }) => name).join(', ');

  return (
    <>
      <button
        type="button"
        popoverTarget={panelId}
        disabled={boundaryEditOpen}
        className="rounded border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium enabled:hover:bg-stone-100 disabled:opacity-50"
      >
        {t('userMenu.trigger', { name: currentUser.name, role })}
      </button>
      <section
        ref={panelRef}
        id={panelId}
        popover="auto"
        aria-label={t('userMenu.label')}
        className="inset-auto top-13 right-4 w-96 space-y-4 rounded-lg border border-stone-200 bg-white p-4 text-sm text-stone-800 shadow-lg"
      >
        <p className="font-semibold">{currentUser.name}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="text-stone-500">{t('userMenu.role')}</dt>
          <dd>{role}</dd>
          <dt className="text-stone-500">{t('userMenu.scope')}</dt>
          <dd>{scope}</dd>
        </dl>
        <label className="block space-y-1 text-stone-500">
          <span>{t('demoAccount')}</span>
          <select
            className="w-full rounded border border-stone-300 bg-white px-2 py-1.5 text-stone-800"
            value={currentUser.id}
            onChange={(event) => {
              const userId = event.target.value;
              // Hidden first, so that focus returns to the menu button when the question closes.
              if (formsUnsaved) panelRef.current?.hidePopover();
              askBeforeDiscard(null, () => {
                switchUser(userId);
              });
            }}
          >
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {t(`role.${user.role}`)}: {user.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="w-full rounded border border-stone-300 px-3 py-1.5 font-medium hover:bg-stone-100"
          onClick={() => {
            // Hidden first, so that focus returns to the menu button when the dialog closes.
            panelRef.current?.hidePopover();
            setConfirmingReset(true);
          }}
        >
          {t('reset.action')}
        </button>
      </section>
      {/* Outside the panel: opening a modal closes the popover and would hide a nested dialog. */}
      <ConfirmDialog
        open={confirmingReset}
        title={t('reset.title')}
        text={t('reset.text')}
        confirmLabel={t('reset.confirm')}
        onConfirm={resetDemoData}
        onClose={() => {
          setConfirmingReset(false);
        }}
      />
    </>
  );
}
