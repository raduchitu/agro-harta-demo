import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';
import { PATHS } from '@/lib/paths';
import { usePermission } from '@/store';
import { UnsavedDialog } from './UnsavedDialog';
import { UserMenu } from './UserMenu';

const NAV_ITEMS = ['dashboard', 'clients', 'map', 'import', 'parcel', 'insurance'] as const;

export function AppShell() {
  const { t } = useTranslation();
  const canImport = usePermission('shp.import');
  const navItems = NAV_ITEMS.filter((item) => item !== 'import' || canImport);
  return (
    <div className="flex h-screen flex-col bg-stone-50 text-stone-800">
      <header className="flex items-center gap-6 border-b border-stone-200 bg-white px-4 py-2">
        <span className="text-lg font-semibold text-green-800">{t('appName')}</span>
        <nav aria-label={t('nav.label')} className="flex gap-1">
          {navItems.map((item) => (
            <NavLink
              key={item}
              to={PATHS[item]}
              end
              className={({ isActive }) =>
                `rounded px-3 py-1.5 text-sm font-medium ${
                  isActive ? 'bg-green-100 text-green-900' : 'text-stone-600 hover:bg-stone-100'
                }`
              }
            >
              {t(`nav.${item}`)}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-4">
          <span
            className="rounded bg-amber-100 px-2 py-1 text-xs font-medium text-amber-900"
            title={t('demoDataHint')}
          >
            {t('demoData')}
          </span>
          <UserMenu />
        </div>
      </header>
      <main className="min-h-0 flex-1">
        <Outlet />
      </main>
      <UnsavedDialog />
    </div>
  );
}
