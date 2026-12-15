import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import type { Permission } from '@/domain/types';
import { PATHS } from '@/lib/paths';
import { usePermission } from '@/store';

interface RequirePermissionProps {
  permission: Permission;
  children: ReactNode;
}

/** Route guard: opens the dashboard when the current account lacks the permission. */
export function RequirePermission({ permission, children }: RequirePermissionProps) {
  return usePermission(permission) ? children : <Navigate to={PATHS.dashboard} replace />;
}
