import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  HeartHandshake,
  MapPin,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DashboardSummary } from '@/types/api';
import { Card } from '@/components/ui/card';
import { FundTypeChip } from '@/components/common/FundTypeChip';
import { MoneyText } from '@/components/common/MoneyText';
import { DateText } from '@/components/common/DateText';
import { EmptyState } from '@/components/common/EmptyState';
import { adminPath } from '@/lib/admin-path';

interface PanelShellProps {
  title: string;
  viewAllHref?: string;
  icon: ReactNode;
  children: ReactNode;
}

function PanelShell({ title, viewAllHref, icon, children }: PanelShellProps) {
  const { t } = useTranslation();
  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <span className="text-muted-foreground" aria-hidden="true">
            {icon}
          </span>
          {title}
        </h2>
        {viewAllHref && (
          <Link
            to={viewAllHref}
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            {t('common.viewAll')}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
      <div className="flex flex-1 flex-col">{children}</div>
    </Card>
  );
}

function PanelEmpty({ label, icon = CheckCircle2 }: { label: string; icon?: typeof CheckCircle2 }) {
  return <EmptyState compact icon={icon} title={label} className="m-4 border-0" />;
}

export function RecentDonationsPanel({ data }: { data: DashboardSummary }) {
  const { t } = useTranslation();
  return (
    <PanelShell
      title={t('dashboard.panels.recentDonations')}
      viewAllHref={adminPath('/fundraising/donations')}
      icon={<HeartHandshake className="h-4 w-4" />}
    >
      {data.recentDonations.length === 0 ? (
        <PanelEmpty label={t('dashboard.recentDonations.empty')} icon={HeartHandshake} />
      ) : (
        <ul className="divide-y">
          {data.recentDonations.map((donation) => (
            <li key={donation.id} className="flex items-start gap-3 px-5 py-3">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <FundTypeChip fundType={donation.fundType} />
                  <span className="text-xs text-muted-foreground">
                    {donation.isAnonymous
                      ? t('dashboard.recentDonations.anonymous')
                      : donation.donorName}
                  </span>
                </div>
                <p className="truncate text-sm">
                  {t('dashboard.recentDonations.toCampaign', { campaign: donation.campaignTitle })}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <MoneyText amount={donation.amount} className="text-sm font-semibold" />
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  <DateText value={donation.createdAt} />
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </PanelShell>
  );
}

export function PendingApprovalsPanel({ data }: { data: DashboardSummary }) {
  const { t } = useTranslation();
  return (
    <PanelShell
      title={t('dashboard.panels.pendingApprovals')}
      viewAllHref={adminPath('/workflow/approvals')}
      icon={<ClipboardCheck className="h-4 w-4" />}
    >
      {data.pendingApprovalsList.length === 0 ? (
        <PanelEmpty label={t('dashboard.approvals.empty')} />
      ) : (
        <ul className="divide-y">
          {data.pendingApprovalsList.map((item) => (
            <li key={`${item.entityType}-${item.id}`}>
              <Link
                to={item.href}
                className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-warning/10 text-warning">
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{item.title}</span>
                  <span className="block text-[11px] text-muted-foreground">
                    {t(`dashboard.approvals.${item.entityType}`)} ·{' '}
                    <DateText value={item.submittedAt} />
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PanelShell>
  );
}

export function UpcomingEventsPanel({ data }: { data: DashboardSummary }) {
  const { t } = useTranslation();
  return (
    <PanelShell
      title={t('dashboard.panels.upcomingEvents')}
      viewAllHref={adminPath('/events')}
      icon={<CalendarDays className="h-4 w-4" />}
    >
      {data.upcomingEventsList.length === 0 ? (
        <PanelEmpty label={t('dashboard.events.empty')} icon={CalendarDays} />
      ) : (
        <ul className="divide-y">
          {data.upcomingEventsList.map((event) => (
            <li key={event.id} className="px-5 py-3">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/10 bg-primary/5 text-primary">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-sm font-medium">{event.titleAm}</p>
                  <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {event.location}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    <DateText value={event.startDateTime} withTime /> ·{' '}
                    {t('dashboard.events.registered', { count: event.registeredCount })}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </PanelShell>
  );
}

export function NeedsAttentionPanel({ data }: { data: DashboardSummary }) {
  const { t } = useTranslation();
  return (
    <PanelShell
      title={t('dashboard.panels.needsAttention')}
      icon={<AlertTriangle className="h-4 w-4" />}
    >
      {data.needsAttention.length === 0 ? (
        <PanelEmpty label={t('dashboard.attention.empty')} />
      ) : (
        <ul className="divide-y">
          {data.needsAttention.map((item) => (
            <li key={item.id}>
              <Link
                to={item.href}
                className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-warning/10 text-warning">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {item.kind === 'pending_announcement'
                      ? 'Pending announcements'
                      : item.kind === 'scheduled_announcement'
                        ? 'Scheduled announcements'
                        : t(`dashboard.attention.${item.kind}`)}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {item.title}
                  </span>
                </span>
                <span className="shrink-0 text-[11px] font-medium text-primary">
                  {t('dashboard.attention.fix')}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PanelShell>
  );
}
