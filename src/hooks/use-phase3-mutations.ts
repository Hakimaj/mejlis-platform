import { useMutation, useQueryClient } from '@tanstack/react-query';
import { campaignsApi } from '@/api/campaigns';
import { donationsApi } from '@/api/donations';
import { expensesApi } from '@/api/expenses';
import { eventsApi } from '@/api/events';
import { approvalsApi } from '@/api/approvals';
import type { CampaignStatus, ZakatCategory } from '@/types';
import type {
  ApprovalKind,
  CampaignInput,
  EventInput,
  ExpenseInput,
  OfflineDonationInput,
} from '@/types/api';

export function usePhase3Mutations() {
  const qc = useQueryClient();
  const invalidateFinance = () => {
    void qc.invalidateQueries({ queryKey: ['campaigns'] });
    void qc.invalidateQueries({ queryKey: ['donations'] });
    void qc.invalidateQueries({ queryKey: ['expenses'] });
    void qc.invalidateQueries({ queryKey: ['dashboard'] });
    void qc.invalidateQueries({ queryKey: ['approvals'] });
    void qc.invalidateQueries({ queryKey: ['notifications'] });
  };
  const invalidateEvents = () => {
    void qc.invalidateQueries({ queryKey: ['events'] });
    void qc.invalidateQueries({ queryKey: ['registrations'] });
    void qc.invalidateQueries({ queryKey: ['dashboard'] });
  };

  return {
    createCampaign: useMutation({
      mutationFn: (input: CampaignInput) => campaignsApi.create(input),
      onSuccess: invalidateFinance,
    }),
    updateCampaign: useMutation({
      mutationFn: ({ id, input }: { id: string; input: Partial<CampaignInput> }) =>
        campaignsApi.update(id, input),
      onSuccess: invalidateFinance,
    }),
    transitionCampaign: useMutation({
      mutationFn: ({ id, status }: { id: string; status: CampaignStatus }) =>
        campaignsApi.transition(id, status),
      onSuccess: invalidateFinance,
    }),
    addCampaignUpdate: useMutation({
      mutationFn: ({
        id,
        input,
      }: {
        id: string;
        input: { title: string; content: string; imageUrl?: string };
      }) => campaignsApi.addUpdate(id, input),
      onSuccess: invalidateFinance,
    }),
    recordOfflineDonation: useMutation({
      mutationFn: (input: OfflineDonationInput) => donationsApi.recordOffline(input),
      onSuccess: invalidateFinance,
    }),
    reverifyDonation: useMutation({
      mutationFn: (id: string) => donationsApi.reverify(id),
      onSuccess: invalidateFinance,
    }),
    createExpense: useMutation({
      mutationFn: (input: ExpenseInput) => expensesApi.create(input),
      onSuccess: invalidateFinance,
    }),
    publishExpenseReport: useMutation({
      mutationFn: () => expensesApi.publishReport(),
      onSuccess: invalidateFinance,
    }),
    createEvent: useMutation({
      mutationFn: (input: EventInput) => eventsApi.create(input),
      onSuccess: invalidateEvents,
    }),
    updateEvent: useMutation({
      mutationFn: ({ id, input }: { id: string; input: Partial<EventInput> }) =>
        eventsApi.update(id, input),
      onSuccess: invalidateEvents,
    }),
    cancelEvent: useMutation({
      mutationFn: ({ id, reason }: { id: string; reason: string }) =>
        eventsApi.cancel(id, reason),
      onSuccess: invalidateEvents,
    }),
    registerEvent: useMutation({
      mutationFn: ({ eventId, input }: { eventId: string; input: { name: string; phone: string } }) =>
        eventsApi.register(eventId, input),
      onSuccess: invalidateEvents,
    }),
    checkIn: useMutation({
      mutationFn: ({ regId, checkedIn }: { regId: string; checkedIn: boolean }) =>
        eventsApi.checkIn(regId, checkedIn),
      onSuccess: invalidateEvents,
    }),
    decideApproval: useMutation({
      mutationFn: ({
        kind,
        id,
        action,
        comment,
      }: {
        kind: ApprovalKind;
        id: string;
        action: 'approve' | 'request_changes' | 'reject' | 'comment';
        comment?: string;
      }) => approvalsApi.decide(kind, id, { action, comment }),
      onSuccess: () => {
        invalidateFinance();
        void qc.invalidateQueries({ queryKey: ['institutions'] });
      },
    }),
    reviewZakat: useMutation({
      mutationFn: ({
        id,
        decision,
        zakatCategory,
        checklist,
        note,
      }: {
        id: string;
        decision: 'approved' | 'rejected';
        zakatCategory: ZakatCategory;
        checklist: Record<string, boolean>;
        note: string;
      }) => approvalsApi.reviewZakat(id, { decision, zakatCategory, checklist, note }),
      onSuccess: invalidateFinance,
    }),
  };
}
