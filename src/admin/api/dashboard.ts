import { api, buildQuery } from '@/api/client';
import type { DashboardSummary } from '@/types/api';

export interface DashboardQueryParams {
  zoneId?: string | null;
  range?: 'this_week' | 'this_month' | 'this_year' | 'custom';
  dateFrom?: string;
  dateTo?: string;
}

export const dashboardApi = {
  summary: (params: DashboardQueryParams | string | null = {}) => {
    const normalized: DashboardQueryParams =
      typeof params === 'string' || params === null ? { zoneId: params } : params;
    return api.get<DashboardSummary>(
      `/dashboard/summary${buildQuery({
        zoneId: normalized.zoneId,
        range: normalized.range,
        dateFrom: normalized.dateFrom,
        dateTo: normalized.dateTo,
      })}`,
    );
  },
};
