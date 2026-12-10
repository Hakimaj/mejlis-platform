import { api, buildQuery } from '@/api/client';
import type { ZakatCategory } from '@/types';
import type { ApprovalKind, ApprovalQueueItem } from '@/types/api';

export interface ApprovalsResponse {
  items: ApprovalQueueItem[];
  counts: Record<ApprovalKind | 'all', number>;
}

export const approvalsApi = {
  list: (kind: ApprovalKind | 'all' = 'all') =>
    api.get<ApprovalsResponse>(`/approvals${buildQuery({ kind })}`),
  decide: (
    kind: ApprovalKind,
    id: string,
    input: { action: 'approve' | 'request_changes' | 'reject' | 'comment'; comment?: string },
  ) => api.post<{ ok: boolean }>(`/approvals/${kind}/${id}/decision`, input),
  reviewZakat: (
    id: string,
    input: {
      decision: 'approved' | 'rejected';
      zakatCategory: ZakatCategory;
      checklist: Record<string, boolean>;
      note: string;
    },
  ) => api.post(`/approvals/zakat/${id}/review`, input),
};
