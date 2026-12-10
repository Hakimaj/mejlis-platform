import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth';
import { adminPath } from '@/lib/admin-path';
import { BootScreen } from '@/components/common/BootScreen';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const status = useAuthStore((state) => state.status);
  const location = useLocation();

  if (status === 'idle' || status === 'loading') {
    return <BootScreen />;
  }

  if (status === 'unauthenticated') {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`${adminPath('/login')}?redirect=${redirect}`} replace />;
  }

  return <>{children}</>;
}
