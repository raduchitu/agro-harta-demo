import { useTranslation } from 'react-i18next';
import { useCurrentUser, useDemoUsers, useUi } from '@/store';

/** Simulated sign-in: choosing a demo account changes the role and the visible data. */
export function RoleSwitcher() {
  const { t } = useTranslation();
  const users = useDemoUsers();
  const currentUser = useCurrentUser();
  const switchUser = useUi((state) => state.switchUser);
  return (
    <label className="flex items-center gap-2 text-sm text-stone-600">
      {t('demoAccount')}
      <select
        className="rounded border border-stone-300 bg-white px-2 py-1 text-stone-800"
        value={currentUser.id}
        onChange={(event) => {
          switchUser(event.target.value);
        }}
      >
        {users.map(({ id, name, role }) => (
          <option key={id} value={id}>
            {t(`role.${role}`)}: {name}
          </option>
        ))}
      </select>
    </label>
  );
}
