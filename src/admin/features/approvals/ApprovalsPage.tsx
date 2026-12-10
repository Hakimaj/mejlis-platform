import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, MessageSquare, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { ApprovalKind, ApprovalQueueItem } from '@/types/api';
import { useApprovals } from '@/hooks/use-phase3-queries';
import { usePhase3Mutations } from '@/hooks/use-phase3-mutations';
import { usePermissions } from '@/hooks/use-permissions';
import { PageHeader } from '@/components/common/PageHeader';
import { DateText } from '@/components/common/DateText';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/input';
import { ZakatReviewPanel } from './ZakatReviewPanel';
import { publicApi } from '@/public/api';

const TABS: Array<ApprovalKind | 'all'> = [
  'all',
  'institution',
  'campaign',
  'zakat',
  'expense',
  'role_request',
  'announcement',
];

export default function ApprovalsPage() {
  const { t } = useTranslation();
  const { role, can, isSuperAdmin } = usePermissions();
  const [kind, setKind] = useState<ApprovalKind | 'all' | 'public_reports'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [comment, setComment] = useState('');

  const { data, isLoading } = useApprovals(kind === 'public_reports' ? 'all' : kind);
  const { decideApproval } = usePhase3Mutations();
  const queryClient = useQueryClient();
  const publicReports = useQuery({ queryKey: ['public-reports-admin'], queryFn: publicApi.adminReports });
  const updateReport = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'new' | 'in_review' | 'resolved' | 'dismissed' }) =>
      publicApi.updateAdminReport(id, status),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['public-reports-admin'] }),
  });

  const items = data?.items ?? [];
  const selected: ApprovalQueueItem | undefined =
    items.find((i) => i.id === selectedId) ?? items[0];

  const canActOnItem = (item: ApprovalQueueItem) => {
    if (isSuperAdmin) return true;
    if (item.kind === 'institution' || item.kind === 'announcement') {
      return role === 'ZONE_ADMIN';
    }
    if (item.kind === 'zakat') return can('campaign.approve_zakat');
    if (item.kind === 'expense') return role === 'FINANCE_OFFICER';
    return false;
  };

  const act = async (action: 'approve' | 'request_changes' | 'reject') => {
    if (!selected) return;
    if ((action === 'request_changes' || action === 'reject') && !comment.trim()) {
      toast.error(t('approvals.commentRequired'));
      return;
    }
    await decideApproval.mutateAsync({
      kind: selected.kind,
      id: selected.id,
      action,
      comment,
    });
    setComment('');
    toast.success(t('approvals.decisionSaved'));
  };

  return (
    <div className="space-y-4">
      <PageHeader title={t('nav.items.approvals')} />

      <Tabs value={kind} onValueChange={(v) => setKind(v as ApprovalKind | 'all' | 'public_reports')}>
        <TabsList className="flex-wrap">
          {TABS.map((tab) => (
            <TabsTrigger key={tab} value={tab} className="gap-1.5">
              <span>{t(`approvals.tabs.${tab}`)}</span>
              <Badge variant="outline" className="text-[10px]">
                {data?.counts[tab] ?? 0}
              </Badge>
            </TabsTrigger>
          ))}
          <TabsTrigger value="public_reports">{t('approvals.publicReports.title')}</TabsTrigger>
        </TabsList>
      </Tabs>

      {kind === 'public_reports' ? (
        publicReports.isLoading ? <LoadingSkeleton variant="table" /> : (
          <Card className="divide-y">
            {(publicReports.data?.items ?? []).length === 0 ? <EmptyState title={t('approvals.publicReports.empty')} /> :
              (publicReports.data?.items ?? []).map((report) => (
                <div key={report.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="text-sm font-medium">{t(`approvals.publicReports.types.${report.type}`)}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{report.message}</p>
                    <DateText value={report.createdAt} className="text-xs" />
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={() => updateReport.mutate({ id: report.id, status: 'resolved' })}>{t('approvals.publicReports.resolve')}</Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => updateReport.mutate({ id: report.id, status: 'dismissed' })}>{t('approvals.publicReports.dismiss')}</Button>
                  </div>
                </div>
              ))}
          </Card>
        )
      ) : isLoading ? (
        <LoadingSkeleton variant="page" />
      ) : items.length === 0 ? (
        <EmptyState title={t('dashboard.approvals.empty')} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
          <Card className="divide-y overflow-hidden">
            {items.map((item) => (
              <button
                key={`${item.kind}-${item.id}`}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`block w-full p-3.5 text-left transition-colors hover:bg-muted/50 ${
                  selected?.id === item.id ? 'bg-primary/5' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary" className="text-[10px]">
                    {t(`approvals.tabs.${item.kind}`)}
                  </Badge>
                  <DateText value={item.submittedAt} className="text-[11px] text-muted-foreground" />
                </div>
                <p className="mt-1.5 truncate text-sm font-semibold">{item.title}</p>
                <p className="truncate text-xs text-muted-foreground">{item.subtitle}</p>
              </button>
            ))}
          </Card>

          {selected && (
            <Card className="space-y-5 p-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold">{selected.title}</h2>
                  <Badge variant="outline">{t(`approvals.tabs.${selected.kind}`)}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {selected.submittedBy} · <DateText value={selected.submittedAt} withTime />
                </p>
              </div>

              {(selected.before || selected.after) && (
                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  {selected.before && (
                    <div className="rounded-md border p-3">
                      <p className="mb-1 font-semibold text-muted-foreground">{t('approvals.before')}</p>
                      <pre className="whitespace-pre-wrap">{JSON.stringify(selected.before, null, 2)}</pre>
                    </div>
                  )}
                  {selected.after && (
                    <div className="rounded-md border p-3">
                      <p className="mb-1 font-semibold text-primary">{t('approvals.after')}</p>
                      <pre className="whitespace-pre-wrap">{JSON.stringify(selected.after, null, 2)}</pre>
                    </div>
                  )}
                </div>
              )}

              {selected.kind === 'zakat' && selected.campaign ? (
                <ZakatReviewPanel campaign={selected.campaign} onDone={() => setSelectedId(null)} />
              ) : (
                <>
                  {selected.comments.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold">{t('approvals.comments')}</p>
                      <ul className="space-y-1.5 text-xs">
                        {selected.comments.map((c) => (
                          <li key={c.id} className="rounded-md bg-muted/40 p-2.5">
                            <strong>{c.userName}:</strong> {c.text}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {canActOnItem(selected) && (
                    <div className="space-y-3 border-t pt-4">
                      <Textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder={t('approvals.commentPlaceholder')}
                        rows={2}
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" size="sm" onClick={() => void act('approve')}>
                          <CheckCircle2 className="h-4 w-4" />
                          {t('approvals.approve')}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void act('request_changes')}
                        >
                          <MessageSquare className="h-4 w-4" />
                          {t('approvals.requestChanges')}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => void act('reject')}
                        >
                          <XCircle className="h-4 w-4" />
                          {t('approvals.reject')}
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
