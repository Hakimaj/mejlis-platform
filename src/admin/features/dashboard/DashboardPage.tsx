import { useState } from 'react';
import {
  Building2,
  CalendarDays,
  ClipboardCheck,
  Globe2,
  MapPin,
  MapPinOff,
  Megaphone,
  HandCoins,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useDashboardWithRange } from '@/hooks/use-phase4-queries';
import { adminPath } from '@/lib/admin-path';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { usePermissions } from '@/hooks/use-permissions';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DateText } from '@/components/common/DateText';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { StatCard } from '@/components/common/StatCard';
import { FundsCard } from './FundsCard';
import { DashboardCharts } from './DashboardCharts';
import {
  NeedsAttentionPanel,
  PendingApprovalsPanel,
  RecentDonationsPanel,
  UpcomingEventsPanel,
} from './DashboardPanels';

function greetingKey(hour: number) {
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

export default function DashboardPage() {
  const { t, i18n } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const { role } = usePermissions();
  const zoneFilter = useUiStore((state) => state.zoneFilter);
  const [range, setRange] = useState<'this_week' | 'this_month' | 'this_year' | 'custom'>('this_month');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const { data, isLoading, isError, refetch } = useDashboardWithRange({
    zoneId: zoneFilter,
    range,
    dateFrom: range === 'custom' ? dateFrom || undefined : undefined,
    dateTo: range === 'custom' ? dateTo || undefined : undefined,
  });
  const locale = i18n.language === 'en' ? 'en' : 'am';

  const hour = new Date().getHours();
  const greeting = t(`dashboard.greeting.${greetingKey(hour)}`);
  const name = user?.name ?? '';
  const ScopeIcon =
    data?.scope.kind === 'zone' ? MapPin : data?.scope.kind === 'institution' ? Building2 : Globe2;
  const scopeLabel = data ? (locale === 'en' ? data.scope.labelEn : data.scope.labelAm) : '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {data ? (
              <Badge variant="outline" className="gap-1.5 bg-card">
                <ScopeIcon className="h-3 w-3" aria-hidden="true" />
                <span className="text-muted-foreground">{t('scope.label')}:</span>
                {scopeLabel}
              </Badge>
            ) : (
              <Badge variant="outline" className="gap-1.5 bg-card">
                <Globe2 className="h-3 w-3" aria-hidden="true" />
                {t('scope.label')}
              </Badge>
            )}
            <Badge variant="gold">{t(`roles.${role}`)}</Badge>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {t('dashboard.withName', { greeting, name })}
          </h1>
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            <DateText value={new Date()} withWeekday />
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={range} onValueChange={(v) => setRange(v as typeof range)}>
            <SelectTrigger className="h-9 w-40 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="this_week">{t('dashboard.ranges.this_week')}</SelectItem>
              <SelectItem value="this_month">{t('dashboard.ranges.this_month')}</SelectItem>
              <SelectItem value="this_year">{t('dashboard.ranges.this_year')}</SelectItem>
              <SelectItem value="custom">{t('dashboard.ranges.custom')}</SelectItem>
            </SelectContent>
          </Select>
          {range === 'custom' && (
            <>
              <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="h-9 w-36 text-xs" />
              <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="h-9 w-36 text-xs" />
            </>
          )}
        </div>
      </div>

      {isLoading && <LoadingSkeleton variant="page" />}

      {isError && (
        <ErrorState
          title={t('errors.genericTitle')}
          description={t('errors.genericDescription')}
          onRetry={() => void refetch()}
        />
      )}

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              label={t('dashboard.stats.totalMasjids')}
              value={data.totalMasjids}
              hint={t('dashboard.hints.inScope')}
              icon={Building2}
              href={adminPath('/registry/masjids')}
            />
            <FundsCard funds={data.fundsThisMonth} />
            <StatCard
              label={t('dashboard.stats.membershipCollected')}
              value={`ETB ${(data.membershipCollected ?? 0).toLocaleString()}`}
              hint={t('dashboard.hints.membershipCollected')}
              icon={HandCoins}
              href={adminPath('/membership/payments')}
            />
            <StatCard
              label={t('dashboard.stats.withoutMap')}
              value={data.masjidsWithoutMap}
              hint={t('dashboard.hints.needDocuments')}
              icon={MapPinOff}
              href={`${adminPath('/registry/masjids')}?landStatus=no_map`}
              tone="warning"
            />
            <StatCard
              label={t('dashboard.stats.activeCampaigns')}
              value={data.activeCampaigns}
              hint={t('dashboard.hints.activeNow')}
              icon={Megaphone}
              href={`${adminPath('/fundraising/campaigns')}?status=active`}
            />
            <StatCard
              label={t('dashboard.stats.pendingApprovals')}
              value={data.pendingApprovals}
              hint={t('dashboard.hints.approvalsHint')}
              icon={ClipboardCheck}
              href={adminPath('/workflow/approvals')}
              tone="gold"
            />
            <StatCard
              label={t('dashboard.stats.upcomingEvents')}
              value={data.upcomingEvents}
              hint={t('dashboard.hints.eventsHint')}
              icon={CalendarDays}
              href={adminPath('/events')}
            />
          </div>

          <DashboardCharts data={data} />

          <div className="grid gap-4 lg:grid-cols-2">
            <RecentDonationsPanel data={data} />
            <PendingApprovalsPanel data={data} />
            <UpcomingEventsPanel data={data} />
            <NeedsAttentionPanel data={data} />
          </div>
        </>
      )}
    </div>
  );
}
