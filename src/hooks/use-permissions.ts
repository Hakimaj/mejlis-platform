import { useMemo } from 'react';
import { useAuthStore } from '@/stores/auth';
import {
  canAny as roleCanAny,
  hasPermission,
  scopeForRole,
} from '@/lib/permissions';
import type { Permission } from '@/types';

export function usePermissions() {
  const user = useAuthStore((state) => state.user);
  const role = user?.role ?? 'VIEWER';

  return useMemo(() => {
    const can = (permission: Permission) => hasPermission(role, permission);
    return {
      role,
      can,
      canAny: (permissions: Permission[]) => roleCanAny(role, permissions),
      scope: scopeForRole(role, user?.zoneId, user?.institutionId),
      zoneId: user?.zoneId,
      institutionId: user?.institutionId,
      isSuperAdmin: role === 'SUPER_ADMIN',
      isReadOnly: role === 'VIEWER',
    };
  }, [role, user?.zoneId, user?.institutionId]);
}
