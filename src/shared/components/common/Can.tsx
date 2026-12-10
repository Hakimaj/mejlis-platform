import type { ReactNode } from 'react';
import type { Permission } from '@/types';
import { usePermissions } from '@/hooks/use-permissions';

interface CanProps {
  permission?: Permission;
  anyOf?: Permission[];
  children: ReactNode;
  fallback?: ReactNode;
}

export function Can({ permission, anyOf, children, fallback = null }: CanProps) {
  const { can, canAny } = usePermissions();
  const allowed = anyOf ? canAny(anyOf) : permission ? can(permission) : true;
  return <>{allowed ? children : fallback}</>;
}
