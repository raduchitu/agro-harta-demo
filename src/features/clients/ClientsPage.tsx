import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Page } from '@/components/ui/Page';
import type { RoIdentifier } from '@/domain/types';
import { useCurrentUser, useDemoUsers, usePermission, useScopedData, useUi } from '@/store';
import { ClientEditForm } from './ClientEditForm';
import { ClientRow, editButtonId, type NamedOwner } from './ClientRow';
import type { ClientDraft, EditedClient } from './clientForm';
import { buildTree } from './clientNodes';
import { RoIdentifierForm } from './RoIdentifierForm';
import { UserList } from './UserList';

export function ClientsPage() {
  const { t } = useTranslation('clients');
  const userId = useCurrentUser().id;
  const canManageUsers = usePermission('users.manage');
  return (
    <Page title={t('title')}>
      {/* The users are beside the hierarchy, and below it in a narrow window. */}
      <div className="flex flex-wrap items-start gap-x-8 p-4 text-sm">
        {/* Keyed, so that every level starts expanded for the new account after a switch. */}
        <ClientHierarchy key={userId} />
        {canManageUsers && <UserList />}
      </div>
    </Page>
  );
}

/** What the dialog for an APIA code does: a first code of a client, or a correction. */
type EditedRoCode =
  { type: 'first'; client: NamedOwner } | { type: 'correction'; roIdentifier: RoIdentifier };

/** Every client of the user. An administrator adds and edits them and their APIA codes. */
function ClientHierarchy() {
  const { t } = useTranslation('clients');
  const scoped = useScopedData();
  const users = useDemoUsers();
  const tree = useMemo(() => buildTree(scoped), [scoped]);
  const canManage = usePermission('clients.manage');
  const saveHolding = useUi((state) => state.saveHolding);
  const saveCompany = useUi((state) => state.saveCompany);
  const saveFarmer = useUi((state) => state.saveFarmer);
  const addRoIdentifier = useUi((state) => state.addRoIdentifier);
  const correctRoIdentifier = useUi((state) => state.correctRoIdentifier);
  // Kept here and not in each row, because a save opens the client of the saved record.
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  /** The client in the dialog, or `null` while it is closed. */
  const [edited, setEdited] = useState<EditedClient | null>(null);
  /** `null` while the dialog for a code is closed. */
  const [editedCode, setEditedCode] = useState<EditedRoCode | null>(null);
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
  const closeCodeDialog = () => {
    setEditedCode(null);
  };
  const saveCode = (edit: EditedRoCode, code: string) => {
    if (edit.type === 'first') {
      const { owner } = edit.client;
      addRoIdentifier({ code, owner });
      // The button that opened the dialog goes away with the first code.
      savedId.current = owner.id;
    } else {
      correctRoIdentifier(edit.roIdentifier.id, code);
    }
    closeCodeDialog();
  };
  const codeDialogTitle = (edit: EditedRoCode) =>
    edit.type === 'first'
      ? t('ro.addLabel', { name: edit.client.name })
      : t('ro.correctLabel', { code: edit.roIdentifier.code });
  const dialogTitle = (client: EditedClient) =>
    client.record ? t(`form.editTitle.${client.type}`) : t(`add.${client.type}`);

  return (
    // The dialogs inherit the wrapping, which a long name without spaces needs.
    <div className="min-w-0 max-w-4xl flex-1 basis-2xl space-y-4 break-words">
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
      {tree.length === 0 ? (
        <EmptyState title={t('noClients.title')} text={t('noClients.text')} />
      ) : (
        <ul aria-label={t('treeTitle')}>
          {tree.map((node) => (
            <ClientRow
              key={node.filter.id}
              node={node}
              scoped={scoped}
              users={users}
              collapsed={collapsed}
              onToggle={(id) => {
                setExpanded(id, collapsed.has(id));
              }}
              manage={
                canManage
                  ? {
                      onEdit: setEdited,
                      onAddRo: (client) => {
                        setEditedCode({ type: 'first', client });
                      },
                      onCorrectRo: (roIdentifier) => {
                        setEditedCode({ type: 'correction', roIdentifier });
                      },
                    }
                  : null
              }
            />
          ))}
        </ul>
      )}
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
      <Dialog
        open={editedCode !== null}
        title={editedCode ? codeDialogTitle(editedCode) : ''}
        onClose={() => {
          closeCodeDialog();
          focusSaved();
        }}
      >
        {editedCode && (
          <RoIdentifierForm
            corrected={editedCode.type === 'correction' ? editedCode.roIdentifier : undefined}
            onSave={(code) => {
              saveCode(editedCode, code);
            }}
            onCancel={closeCodeDialog}
          />
        )}
      </Dialog>
    </div>
  );
}
