import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Page } from '@/components/ui/Page';
import { useCurrentUser, usePermission, useScopedData, useUi } from '@/store';
import { ClientEditForm } from './ClientEditForm';
import { ClientRow, editButtonId } from './ClientRow';
import type { ClientDraft, EditedClient } from './clientForm';
import { buildTree } from './clientNodes';

// TODO(4.2): RO identifiers, assigned users and access.
export function ClientsPage() {
  const { t } = useTranslation('clients');
  const userId = useCurrentUser().id;
  return (
    <Page title={t('title')}>
      {/* Keyed, so that every level starts expanded for the new account after a switch. */}
      <ClientHierarchy key={userId} />
    </Page>
  );
}

/** Every client of the user. An administrator adds and edits them in one dialog. */
function ClientHierarchy() {
  const { t } = useTranslation('clients');
  const scoped = useScopedData();
  const tree = useMemo(() => buildTree(scoped), [scoped]);
  const canManage = usePermission('clients.manage');
  const saveHolding = useUi((state) => state.saveHolding);
  const saveCompany = useUi((state) => state.saveCompany);
  const saveFarmer = useUi((state) => state.saveFarmer);
  // Kept here and not in each row, because a save opens the holding of the saved company.
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  /** The client in the dialog, or `null` while it is closed. */
  const [edited, setEdited] = useState<EditedClient | null>(null);
  /** The client to focus once the dialog has closed, or `null` after a cancel. */
  const savedId = useRef<string | null>(null);

  const setExpanded = (id: string, expanded: boolean) => {
    const next = new Set(collapsed);
    if (expanded) next.delete(id);
    else next.add(id);
    setCollapsed(next);
  };
  const closeDialog = () => {
    setEdited(null);
  };
  const save = (client: ClientDraft) => {
    switch (client.type) {
      case 'holding':
        savedId.current = saveHolding(client.draft);
        break;
      case 'company':
        savedId.current = saveCompany(client.draft);
        if (client.draft.holdingId) setExpanded(client.draft.holdingId, true);
        break;
      case 'farmer':
        savedId.current = saveFarmer(client.draft);
        break;
    }
    closeDialog();
  };
  // Only after the close, because the browser then returns the focus to the opener. The focus also
  // scrolls the row of the saved client into view.
  const focusSaved = () => {
    if (savedId.current === null) return;
    document.getElementById(editButtonId(savedId.current))?.focus();
    savedId.current = null;
  };
  const dialogTitle = (client: EditedClient) =>
    client.record ? t(`form.editTitle.${client.type}`) : t(`add.${client.type}`);

  return (
    <div className="max-w-4xl space-y-4 p-4 text-sm">
      {canManage && (
        <div className="flex gap-2">
          {(['holding', 'company', 'farmer'] as const).map((type) => (
            <Button
              key={type}
              onClick={() => {
                setEdited({ type, record: undefined });
              }}
            >
              {t(`add.${type}`)}
            </Button>
          ))}
        </div>
      )}
      <ul aria-label={t('treeTitle')}>
        {tree.map((node) => (
          <ClientRow
            key={node.filter.id}
            node={node}
            scoped={scoped}
            collapsed={collapsed}
            onToggle={(id) => {
              setExpanded(id, collapsed.has(id));
            }}
            onEdit={canManage ? setEdited : null}
          />
        ))}
      </ul>
      <Dialog
        open={edited !== null}
        title={edited ? dialogTitle(edited) : ''}
        onClose={() => {
          closeDialog();
          focusSaved();
        }}
      >
        {edited && <ClientEditForm edited={edited} onSave={save} onCancel={closeDialog} />}
      </Dialog>
    </div>
  );
}
