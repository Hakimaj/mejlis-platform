import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/api/admin';
import { dashboardApi, type DashboardQueryParams } from '@/api/dashboard';
import { keepPreviousData } from '@tanstack/react-query';

export const phase4Keys = {
  dashboard: (p: DashboardQueryParams) => ['dashboard', p] as const,
  users: ['admin', 'users'] as const,
  roles: ['admin', 'roles'] as const,
  audit: (p: Record<string, string | undefined>) => ['admin', 'audit', p] as const,
  settings: ['admin', 'settings'] as const,
};

export function useDashboardWithRange(params: DashboardQueryParams) {
  return useQuery({
    queryKey: phase4Keys.dashboard(params),
    queryFn: () => dashboardApi.summary(params),
    placeholderData: keepPreviousData,
  });
}

export function useAdminUsers() {
  return useQuery({
    queryKey: phase4Keys.users,
    queryFn: adminApi.users,
  });
}

export function useRoleMatrix() {
  return useQuery({
    queryKey: phase4Keys.roles,
    queryFn: adminApi.roles,
  });
}

export function useAuditLogs(params: {
  userId?: string;
  action?: string;
  entityType?: string;
  dateFrom?: string;
  dateTo?: string;
}) {
  return useQuery({
    queryKey: phase4Keys.audit(params),
    queryFn: () => adminApi.auditLogs(params),
  });
}

export function useSystemSettings() {
  return useQuery({
    queryKey: phase4Keys.settings,
    queryFn: adminApi.settings,
  });
}
