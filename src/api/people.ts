import { api, buildQuery } from '@/api/client';
import type {
  Paginated,
  PersonDetail,
  PersonInput,
  PersonListItem,
  PersonListParams,
  PositionInput,
  PositionWithLabels,
} from '@/types/api';

export const peopleApi = {
  list: (params: PersonListParams = {}) =>
    api.get<Paginated<PersonListItem>>(
      `/people${buildQuery({
        q: params.q,
        body: params.body,
        title: params.title,
        zoneId: params.zoneId,
        institutionId: params.institutionId,
        isActive: params.isActive,
        hasContact: params.hasContact,
        page: params.page,
        pageSize: params.pageSize,
      })}`,
    ),
  detail: (id: string) => api.get<PersonDetail>(`/people/${id}`),
  checkDuplicate: (params: { fullName?: string; phone?: string; excludeId?: string }) =>
    api.get<Array<{ id: string; fullName: string; isPublic: boolean }>>(
      `/people/check-duplicate${buildQuery(params)}`,
    ),
  create: (input: PersonInput) => api.post<PersonListItem>('/people', input),
  update: (id: string, input: Partial<PersonInput>) =>
    api.patch<PersonListItem>(`/people/${id}`, input),
  remove: (id: string) => api.delete<void>(`/people/${id}`),
  addPosition: (personId: string, input: PositionInput) =>
    api.post<PositionWithLabels>(`/people/${personId}/positions`, input),
  updatePosition: (positionId: string, input: Partial<PositionInput>) =>
    api.patch<PositionWithLabels>(`/positions/${positionId}`, input),
  removePosition: (positionId: string) => api.delete<void>(`/positions/${positionId}`),
};
