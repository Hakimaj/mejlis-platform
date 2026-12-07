import { Navigate, Outlet } from 'react-router-dom';
import type { Permission } from '@/types';
import { usePermissions } from '@/hooks/use-permissions';

interface PermissionBoundaryProps {
  permission?: Permission;
  anyOf?: Permission[];
}

export function PermissionBoundary({ permission, anyOf }: PermissionBoundaryProps) {
  const { can, canAny } = usePermissions();
  const allowed = anyOf ? canAny(anyOf) : permission ? can(permission) : true;

  if (!allowed) return <Navigate to="/403" replace />;
  return <Outlet />;
}
