import { api, buildQuery } from '@/api/client';
import type { Expense } from '@/types';
import type { ExpenseInput, ExpenseListParams, ExpenseListResponse } from '@/types/api';

export const expensesApi = {
  list: (params: ExpenseListParams = {}) =>
    api.get<ExpenseListResponse>(
      `/expenses${buildQuery({
        campaignId: params.campaignId,
        category: params.category,
        approvalStatus: params.approvalStatus,
        page: params.page,
        pageSize: params.pageSize,
      })}`,
    ),
  create: (input: ExpenseInput) => api.post<Expense>('/expenses', input),
  publishReport: () => api.post<{ published: number }>('/expenses/publish-report'),
  remove: (id: string) => api.delete<void>(`/expenses/${id}`),
};
