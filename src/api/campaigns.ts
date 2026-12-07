import { api, buildQuery } from '@/api/client';
import type { CampaignStatus } from '@/types';
import type {
  CampaignDetail,
  CampaignInput,
  CampaignListItem,
  CampaignListParams,
  Paginated,
} from '@/types/api';

export const campaignsApi = {
  list: (params: CampaignListParams = {}) =>
    api.get<Paginated<CampaignListItem>>(
      `/campaigns${buildQuery({
        q: params.q,
        category: params.category,
        fundType: params.fundType,
        status: params.status,
        zoneId: params.zoneId,
        institutionId: params.institutionId,
        zakatEligible: params.zakatEligible,
        dateFrom: params.dateFrom,
        dateTo: params.dateTo,
        sortBy: params.sortBy,
        page: params.page,
        pageSize: params.pageSize,
      })}`,
    ),
  detail: (id: string) => api.get<CampaignDetail>(`/campaigns/${id}`),
  create: (input: CampaignInput) => api.post<CampaignListItem>('/campaigns', input),
  update: (id: string, input: Partial<CampaignInput>) =>
    api.patch<CampaignListItem>(`/campaigns/${id}`, input),
  transition: (id: string, status: CampaignStatus) =>
    api.post<CampaignListItem>(`/campaigns/${id}/transition`, { status }),
  addUpdate: (id: string, input: { title: string; content: string; imageUrl?: string }) =>
    api.post(`/campaigns/${id}/updates`, input),
};
