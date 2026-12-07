import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, PauseCircle, Pencil, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { CampaignStatus } from '@/types';
import { useCampaignDetail } from '@/hooks/use-phase3-queries';
import { usePhase3Mutations } from '@/hooks/use-phase3-mutations';
import { usePermissions } from '@/hooks/use-permissions';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { FundTypeChip } from '@/components/common/FundTypeChip';
import { MoneyText } from '@/components/common/MoneyText';
import { DateText } from '@/components/common/DateText';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { ErrorState } from '@/components/common/ErrorState';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const WORKFLOW_STEPS: CampaignStatus[] = ['draft', 'pending_approval', 'active', 'completed'];

export default function CampaignDetailPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { can, isSuperAdmin } = usePermissions();
  const { data, isLoading, isError, refetch } = useCampaignDetail(id);
  const { transitionCampaign, addCampaignUpdate } = usePhase3Mutations();

  const [updTitle, setUpdTitle] = useState('');
  const [updContent, setUpdContent] = useState('');

  if (isLoading) return <LoadingSkeleton variant="page" />;
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />;

  const { campaign, donorCount, averageGift, gatewaySplit, donations, expenses, auditLogs } = data;
  const pct = campaign.goalAmount
    ? Math.min(100, Math.round((campaign.raisedAmount / campaign.goalAmount) * 100))
    : 0;

  const transition = async (status: CampaignStatus) => {
    try {
      await transitionCampaign.mutateAsync({ id: campaign.id, status });
      toast.success(t(`status.${status}`));
    } catch {
      toast.error(t('campaigns.zakatRequiredError'));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={campaign.titleAm}
        description={campaign.titleEn}
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <FundTypeChip fundType={campaign.fundType} />
            <StatusBadge status={campaign.status} />
            {campaign.fundType === 'zakat' && <StatusBadge status={campaign.zakatEligible} />}
          </div>
        }
        actions={
          can('campaign.create') && (
            <Button asChild size="sm" variant="outline">
              <Link to={`/fundraising/campaigns/${campaign.id}/edit`}>
                <Pencil className="h-4 w-4" />
                {t('common.edit')}
              </Link>
            </Button>
          )
        }
      />

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          {WORKFLOW_STEPS.map((st, idx) => (
            <div key={st} className="flex items-center gap-2 text-xs">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full font-semibold ${
                  campaign.status === st
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {idx + 1}
              </span>
              <span className={campaign.status === st ? 'font-semibold' : 'text-muted-foreground'}>
                {t(`status.${st}`)}
              </span>
              {idx < WORKFLOW_STEPS.length - 1 && <span className="text-muted-foreground">→</span>}
            </div>
          ))}
          <div className="ml-auto flex flex-wrap gap-2">
            {campaign.status === 'draft' && can('campaign.create') && (
              <Button size="sm" onClick={() => void transition('pending_approval')}>
                {t('registry.bulk.submitApproval')}
              </Button>
            )}
            {campaign.status === 'pending_approval' &&
              (isSuperAdmin || can('institution.approve')) && (
                <Button size="sm" onClick={() => void transition('active')}>
                  <CheckCircle2 className="h-4 w-4" />
                  {t('approvals.approve')}
                </Button>
              )}
          </div>
        </div>
      </Card>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="overview">{t('registry.detail.tabs.overview')}</TabsTrigger>
          <TabsTrigger value="donations">
            {t('nav.items.donations')} ({donations.length})
          </TabsTrigger>
          <TabsTrigger value="expenses">
            {t('nav.items.expenses')} ({expenses.length})
          </TabsTrigger>
          <TabsTrigger value="updates">
            {t('campaigns.tabs.updates')} ({campaign.updates?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="documents">{t('registry.detail.tabs.documents')}</TabsTrigger>
          <TabsTrigger value="history">{t('campaigns.tabs.approvalHistory')}</TabsTrigger>
          <TabsTrigger value="settings">{t('nav.items.settings')}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card className="space-y-4 p-5">
            <Progress value={pct} />
            <div className="grid gap-4 sm:grid-cols-4 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">{t('campaigns.raised')}</p>
                <MoneyText amount={campaign.raisedAmount} className="text-lg font-semibold" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{t('campaigns.fields.goalAmount')}</p>
                <MoneyText amount={campaign.goalAmount} className="text-lg font-semibold" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{t('campaigns.donorCount')}</p>
                <p className="text-lg font-semibold tabular-nums">{donorCount}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{t('campaigns.averageGift')}</p>
                <MoneyText amount={averageGift} className="text-lg font-semibold" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">{campaign.description}</p>
            {gatewaySplit.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-3 pt-2">
                {gatewaySplit.map((g) => (
                  <div key={g.gateway} className="rounded-md border p-3 text-xs">
                    <p className="font-semibold uppercase">{g.gateway}</p>
                    <MoneyText amount={g.amount} className="text-sm font-medium" />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="donations">
          <Card className="p-4">
            {donations.length === 0 ? (
              <EmptyState title={t('dashboard.recentDonations.empty')} />
            ) : (
              <ul className="divide-y text-sm">
                {donations.map((d) => (
                  <li key={d.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-medium">
                        {d.isAnonymous ? t('dashboard.recentDonations.anonymous') : d.donorName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {d.gateway} · <DateText value={d.createdAt} />
                      </p>
                    </div>
                    <div className="text-right">
                      <MoneyText amount={d.amount} className="font-semibold" />
                      <div><StatusBadge status={d.status} /></div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="expenses">
          <Card className="p-4">
            {expenses.length === 0 ? (
              <EmptyState title={t('table.emptyTitle')} />
            ) : (
              <ul className="divide-y text-sm">
                {expenses.map((e) => (
                  <li key={e.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-medium">{e.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {e.category} · <DateText value={e.date} />
                      </p>
                    </div>
                    <MoneyText amount={e.amount} className="font-semibold" />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="updates" className="space-y-4">
          {can('campaign.create') && (
            <Card className="space-y-3 p-4">
              <Input
                value={updTitle}
                onChange={(e) => setUpdTitle(e.target.value)}
                placeholder={t('campaigns.updates.titlePlaceholder')}
              />
              <Textarea
                value={updContent}
                onChange={(e) => setUpdContent(e.target.value)}
                placeholder={t('campaigns.updates.contentPlaceholder')}
                rows={2}
              />
              <Button
                type="button"
                size="sm"
                onClick={async () => {
                  if (!updTitle.trim() || !updContent.trim()) return;
                  await addCampaignUpdate.mutateAsync({
                    id: campaign.id,
                    input: { title: updTitle, content: updContent },
                  });
                  setUpdTitle('');
                  setUpdContent('');
                  toast.success(t('campaigns.updates.posted'));
                }}
              >
                <Plus className="h-4 w-4" />
                {t('campaigns.updates.post')}
              </Button>
            </Card>
          )}
          <Card className="p-4">
            {(campaign.updates?.length ?? 0) === 0 ? (
              <EmptyState title={t('table.emptyTitle')} />
            ) : (
              <ul className="divide-y">
                {campaign.updates?.map((u) => (
                  <li key={u.id} className="space-y-1 py-3">
                    <div className="flex justify-between text-sm font-semibold">
                      <span>{u.title}</span>
                      <DateText value={u.createdAt} className="text-xs text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground">{u.content}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="documents">
          <Card className="p-4">
            {(campaign.documents?.length ?? 0) === 0 ? (
              <EmptyState title={t('registry.detail.noDocuments')} />
            ) : (
              <ul className="divide-y text-sm">
                {campaign.documents?.map((d) => (
                  <li key={d.id} className="py-2">{d.fileName}</li>
                ))}
              </ul>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card className="p-4">
            {campaign.zakatReviewNote && (
              <div className="mb-3 rounded-md border bg-muted/30 p-3 text-xs">
                <strong>{t('approvals.zakatReviewTitle')}:</strong> {campaign.zakatReviewNote}
              </div>
            )}
            {auditLogs.length === 0 ? (
              <EmptyState title={t('registry.detail.noHistory')} />
            ) : (
              <ul className="divide-y text-xs">
                {auditLogs.map((log) => (
                  <li key={log.id} className="flex justify-between py-2">
                    <span className="font-medium">{log.action}</span>
                    <DateText value={log.createdAt} withTime className="text-muted-foreground" />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <Card className="flex flex-wrap gap-2 p-4">
            {campaign.status === 'active' && (
              <Button variant="outline" size="sm" onClick={() => void transition('paused')}>
                <PauseCircle className="h-4 w-4" />
                {t('campaigns.actions.pause')}
              </Button>
            )}
            {campaign.status === 'paused' && (
              <Button size="sm" onClick={() => void transition('active')}>
                {t('campaigns.actions.resume')}
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => void transition('completed')}>
              <CheckCircle2 className="h-4 w-4" />
              {t('campaigns.actions.complete')}
            </Button>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
