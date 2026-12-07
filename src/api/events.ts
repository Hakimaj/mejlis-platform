import { api, buildQuery } from '@/api/client';
import type { Event, EventRegistration } from '@/types';
import type { EventDetailResponse, EventInput, EventListParams, Paginated } from '@/types/api';

export const eventsApi = {
  list: (params: EventListParams = {}) =>
    api.get<Paginated<Event>>(
      `/events${buildQuery({
        q: params.q,
        type: params.type,
        status: params.status,
        page: params.page,
        pageSize: params.pageSize,
      })}`,
    ),
  detail: (id: string) => api.get<EventDetailResponse>(`/events/${id}`),
  create: (input: EventInput) => api.post<Event>('/events', input),
  update: (id: string, input: Partial<EventInput>) => api.patch<Event>(`/events/${id}`, input),
  cancel: (id: string, reason: string) => api.post<Event>(`/events/${id}/cancel`, { reason }),
  registrations: (params: { eventId?: string; q?: string } = {}) =>
    api.get<{ items: Array<EventRegistration & { eventTitleAm: string }>; total: number }>(
      `/events/registrations${buildQuery(params)}`,
    ),
  register: (eventId: string, input: { name: string; phone: string }) =>
    api.post<EventRegistration>(`/events/${eventId}/register`, input),
  checkIn: (regId: string, checkedIn: boolean) =>
    api.post<EventRegistration>(`/registrations/${regId}/checkin`, { checkedIn }),
  remind: (eventId: string) => api.post<{ sent: number }>(`/events/${eventId}/remind`),
};
