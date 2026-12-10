import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { campaignsApi } from '@/api/campaigns';
import { donationsApi } from '@/api/donations';
import { expensesApi } from '@/api/expenses';
import { eventsApi } from '@/api/events';
import { approvalsApi } from '@/api/approvals';
import type {
  ApprovalKind,
  CampaignListParams,
  DonationListParams,
  EventListParams,
  ExpenseListParams,
} from '@/types/api';

export const phase3Keys = {
  campaigns: (p: CampaignListParams) => ['campaigns', p] as const,
  campaignDetail: (id?: string) => ['campaigns', 'detail', id ?? ''] as const,
  donations: (p: DonationListParams) => ['donations', p] as const,
  expenses: (p: ExpenseListParams) => ['expenses', p] as const,
  events: (p: EventListParams) => ['events', p] as const,
  eventDetail: (id?: string) => ['events', 'detail', id ?? ''] as const,
  registrations: (p: { eventId?: string; q?: string }) => ['registrations', p] as const,
  approvals: (kind: ApprovalKind | 'all') => ['approvals', kind] as const,
};

export function useCampaigns(params: CampaignListParams) {
  return useQuery({
    queryKey: phase3Keys.campaigns(params),
    queryFn: () => campaignsApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useCampaignDetail(id?: string) {
  return useQuery({
    queryKey: phase3Keys.campaignDetail(id),
    queryFn: () => campaignsApi.detail(id!),
    enabled: Boolean(id),
  });
}

export function useDonations(params: DonationListParams) {
  return useQuery({
    queryKey: phase3Keys.donations(params),
    queryFn: () => donationsApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useExpenses(params: ExpenseListParams) {
  return useQuery({
    queryKey: phase3Keys.expenses(params),
    queryFn: () => expensesApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useEvents(params: EventListParams) {
  return useQuery({
    queryKey: phase3Keys.events(params),
    queryFn: () => eventsApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useEventDetail(id?: string) {
  return useQuery({
    queryKey: phase3Keys.eventDetail(id),
    queryFn: () => eventsApi.detail(id!),
    enabled: Boolean(id),
  });
}

export function useRegistrations(params: { eventId?: string; q?: string }) {
  return useQuery({
    queryKey: phase3Keys.registrations(params),
    queryFn: () => eventsApi.registrations(params),
  });
}

export function useApprovals(kind: ApprovalKind | 'all' = 'all') {
  return useQuery({
    queryKey: phase3Keys.approvals(kind),
    queryFn: () => approvalsApi.list(kind),
  });
}
