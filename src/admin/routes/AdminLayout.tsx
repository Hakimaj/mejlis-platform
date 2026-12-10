import { AppShell } from '@/components/layout/AppShell';
import { AdminSessionEffects } from '@/components/layout/AdminSessionEffects';
import { ProtectedRoute } from './ProtectedRoute';

export default function AdminLayout() {
  return (
    <>
      <AdminSessionEffects />
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    </>
  );
}
