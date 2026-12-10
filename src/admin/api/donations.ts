import { api, buildQuery } from '@/api/client';
import type { Donation } from '@/types';
import type {
  DonationListParams,
  DonationListResponse,
  OfflineDonationInput,
  ReconciliationRow,
} from '@/types/api';

export const donationsApi = {
  list: (params: DonationListParams = {}) =>
    api.get<DonationListResponse>(
      `/donations${buildQuery({
        q: params.q,
        campaignId: params.campaignId,
        fundType: params.fundType,
        gateway: params.gateway,
        status: params.status,
        dateFrom: params.dateFrom,
        dateTo: params.dateTo,
        amountMin: params.amountMin,
        amountMax: params.amountMax,
        source: params.source,
        page: params.page,
        pageSize: params.pageSize,
      })}`,
    ),
  recordOffline: (input: OfflineDonationInput) =>
    api.post<Donation>('/donations/offline', input),
  reverify: (id: string) => api.post<Donation>(`/donations/${id}/reverify`),
  resendReceipt: (id: string) => api.post<{ sent: boolean }>(`/donations/${id}/resend-receipt`),
  reconcile: (rows: Array<{ txRef: string; amount: number }>) =>
    api.post<ReconciliationRow[]>('/donations/reconcile', { rows }),
};
