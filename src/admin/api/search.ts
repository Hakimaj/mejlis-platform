import { api, buildQuery } from '@/api/client';
import type { NotificationResponse, SearchResponse } from '@/types/api';

export const searchApi = {
  search: (query: string, lang: 'am' | 'en' = 'am') =>
    api.get<SearchResponse>(`/search${buildQuery({ q: query, lang })}`),
};

export const notificationsApi = {
  list: () => api.get<NotificationResponse>('/notifications'),
};

export const auditApi = {
  logReveal: (input: { personId: string; field: 'phone' | 'email' }) =>
    api.post<{ logged: boolean }>('/audit/reveal', input),
};
