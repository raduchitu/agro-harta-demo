import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import type { User } from '@/domain/types';
import { useDemoUsers } from '@/store';
import { UserAccessForm } from './UserAccessForm';

/** Every user, with a button to change the access. Only for a user with `users.manage`. */
export function UserList() {
  const { t } = useTranslation(['clients', 'common']);
  const users = useDemoUsers();
  /** The user in the dialog, or `null` while it is closed. */
  const [edited, setEdited] = useState<User | null>(null);
  const closeDialog = () => {
    setEdited(null);
  };

  return (
    <section className="w-80 break-words">
      <h2 className="py-2 font-semibold">{t('users.title')}</h2>
      <ul aria-label={t('users.title')}>
        {users.map((user) => (
          <li key={user.id} className="flex items-center gap-3 border-b border-stone-200 py-2">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{user.name}</p>
              <p className="text-stone-500">{t(`common:role.${user.role}`)}</p>
            </div>
            <Button
              className="shrink-0"
              aria-label={t('users.editLabel', { name: user.name })}
              onClick={() => {
                setEdited(user);
              }}
            >
              {t('users.edit')}
            </Button>
          </li>
        ))}
      </ul>
      <Dialog
        open={edited !== null}
        title={edited ? t('users.editLabel', { name: edited.name }) : ''}
        onClose={closeDialog}
      >
        {edited && <UserAccessForm user={edited} onClose={closeDialog} />}
      </Dialog>
    </section>
  );
}
