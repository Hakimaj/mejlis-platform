import { api, buildQuery } from '@/api/client';
import type { Announcement } from '@/types';
import type {
  AnnouncementAdminList,
  AnnouncementAdminListParams,
  AnnouncementInput,
} from '@/types/api';

export const announcementsApi = {
  list: (params: AnnouncementAdminListParams = {}) =>
    api.get<AnnouncementAdminList>(
      `/announcements${buildQuery({
        page: params.page,
        pageSize: params.pageSize,
        q: params.q,
        status: params.status,
        category: params.category,
        scopeLevel: params.scopeLevel,
        dateFrom: params.dateFrom,
        dateTo: params.dateTo,
      })}`,
    ),
  detail: (id: string) => api.get<Announcement>(`/announcements/${id}`),
  create: (input: AnnouncementInput) => api.post<Announcement>('/announcements', input),
  update: (id: string, input: Partial<AnnouncementInput>) =>
    api.patch<Announcement>(`/announcements/${id}`, input),
  submit: (id: string) => api.post<Announcement>(`/announcements/${id}/submit`),
  publish: (id: string) => api.post<Announcement>(`/announcements/${id}/publish`),
  archive: (id: string) => api.post<Announcement>(`/announcements/${id}/archive`),
  togglePin: (id: string, pinned: boolean) =>
    api.patch<Announcement>(`/announcements/${id}`, { pinned }),
  remove: (id: string) => api.delete<void>(`/announcements/${id}`),
};
