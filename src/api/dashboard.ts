import { api, buildQuery } from '@/api/client';
import type { DashboardSummary } from '@/types/api';

export const dashboardApi = {
  summary: (zoneId?: string | null) =>
    api.get<DashboardSummary>(`/dashboard/summary${buildQuery({ zoneId })}`),
};
