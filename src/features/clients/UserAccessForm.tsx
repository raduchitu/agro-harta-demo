import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Message } from '@/components/ui/Message';
import { PERMISSIONS, type OwnerRef, type User } from '@/domain/types';
import { RefusedError } from '@/lib/errors';
import { useScopedData, useUi } from '@/store';
import { needsAllClients, type UserAccess } from './userAccess';

interface CheckboxProps {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

function Checkbox({ label, checked, onCheckedChange }: CheckboxProps) {
  return (
    <label className="flex items-center gap-2 py-1">
      <input
        type="checkbox"
        className="accent-green-700"
        checked={checked}
        onChange={(event) => {
          onCheckedChange(event.target.checked);
        }}
      />
      <span className="min-w-0">{label}</span>
    </label>
  );
}

interface UserAccessFormProps {
  user: User;
  /** Called after a save and after a cancel. */
  onClose: () => void;
}

/** The clients and the permissions of one user. Mounted only while its dialog is open. */
export function UserAccessForm({ user, onClose }: UserAccessFormProps) {
  const { t } = useTranslation(['clients', 'common']);
  // Every client, because a user who manages users has access to all of them (E04-REQ-43).
  const { companies, farmers } = useScopedData();
  const updateUserAccess = useUi((state) => state.updateUserAccess);
  const [allClients, setAllClients] = useState(user.scope === 'all');
  /** Kept while "all clients" hides the list. */
  const [owners, setOwners] = useState<OwnerRef[]>(user.scope === 'all' ? [] : user.scope);
  const [permissions, setPermissions] = useState(user.permissions);
  const [problem, setProblem] = useState<'needsAllClients' | 'lastAdministrator' | null>(null);

  const clients: { owner: OwnerRef; label: string }[] = [
    ...companies.map(({ id, name }) => ({ owner: { kind: 'company' as const, id }, label: name })),
    // Two farmers can have the same name.
    ...farmers.map(({ id, name, cnp }) => ({
      owner: { kind: 'farmer' as const, id },
      label: t('access.farmer', { name, cnp }),
    })),
  ];

  const save = () => {
    const access: UserAccess = { permissions, scope: allClients ? 'all' : owners };
    if (needsAllClients(access)) {
      setProblem('needsAllClients');
      return;
    }
    try {
      updateUserAccess(user.id, access);
    } catch (error) {
      if (!(error instanceof RefusedError) || error.reason !== 'lastAdministrator') throw error;
      setProblem(error.reason);
      return;
    }
    onClose();
  };

  return (
    <form
      noValidate
      className="mt-4 space-y-4 text-sm"
      // Any change of a checkbox answers the message.
      onChange={() => {
        setProblem(null);
      }}
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      {/* A fieldset is otherwise as wide as a long name without spaces. */}
      <fieldset className="min-w-0">
        <legend className="font-medium text-stone-700">{t('access.clients')}</legend>
        <Checkbox
          label={t('access.allClients')}
          checked={allClients}
          onCheckedChange={setAllClients}
        />
        {!allClients &&
          clients.map(({ owner, label }) => (
            <Checkbox
              key={owner.id}
              label={label}
              checked={owners.some(({ id }) => id === owner.id)}
              onCheckedChange={(checked) => {
                setOwners(
                  checked ? [...owners, owner] : owners.filter(({ id }) => id !== owner.id),
                );
              }}
            />
          ))}
      </fieldset>
      <fieldset>
        <legend className="font-medium text-stone-700">{t('access.permissionsTitle')}</legend>
        {PERMISSIONS.map((permission) => (
          <Checkbox
            key={permission}
            label={t(`access.permissions.${permission}`)}
            checked={permissions.includes(permission)}
            onCheckedChange={(checked) => {
              setPermissions(
                checked
                  ? [...permissions, permission]
                  : permissions.filter((other) => other !== permission),
              );
            }}
          />
        ))}
      </fieldset>
      {problem && <Message kind="error">{t(`access.errors.${problem}`)}</Message>}
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>{t('common:cancel')}</Button>
        <Button type="submit" variant="primary">
          {t('common:save')}
        </Button>
      </div>
    </form>
  );
}
