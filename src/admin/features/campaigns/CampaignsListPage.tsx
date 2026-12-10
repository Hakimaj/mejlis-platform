import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Building2,
  HandCoins,
  HeartHandshake,
  LayoutGrid,
  Plus,
  Siren,
  Table2,
  Utensils,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ColumnDef } from '@tanstack/react-table';
import type { CampaignCategory, CampaignStatus, FundType, ZakatEligibility } from '@/types';
import type { CampaignListItem } from '@/types/api';
import { adminPath } from '@/lib/admin-path';
import { useCampaigns } from '@/hooks/use-phase3-queries';
import { useInstitutions, useZones } from '@/hooks/use-api-queries';
import { usePermissions } from '@/hooks/use-permissions';
import { useTableQueryState } from '@/components/common/data-table/use-table-query-state';
import { DataTable } from '@/components/common/data-table/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { FundTypeChip } from '@/components/common/FundTypeChip';
import { MoneyText } from '@/components/common/MoneyText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Can } from '@/components/common/Can';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const CATEGORY_ICON: Record<CampaignCategory, typeof Building2> = {
  building: Building2,
  feeding: Utensils,
  zakat: HandCoins,
  sadaqah: HeartHandshake,
  education: BookOpen,
  emergency: Siren,
};

const CATEGORIES: CampaignCategory[] = [
  'building',
  'feeding',
  'zakat',
  'sadaqah',
  'education',
  'emergency',
];
const FUNDS: FundType[] = ['zakat', 'sadaqah', 'waqf', 'emergency'];
const STATUSES: CampaignStatus[] = [
  'draft',
  'pending_approval',
  'active',
  'paused',
  'completed',
  'rejected',
];

function daysLeft(endDate: string) {
  return Math.max(0, Math.ceil((new Date(endDate).getTime() - Date.now()) / 86_400_000));
}

export default function CampaignsListPage() {
  const { t, i18n } = useTranslation();
  const { isSuperAdmin } = usePermissions();
  const locale = i18n.language === 'en' ? 'en' : 'am';

  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [sortBy, setSortBy] = useState<'newest' | 'closest_goal' | 'ending_soon'>('newest');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const filterIds = useMemo(
    () => ['category', 'fundType', 'status', 'zoneId', 'institutionId', 'zakatEligible'],
    [],
  );
  const { state, setState } = useTableQueryState({ filterIds, defaultPageSize: 12 });
  const { data: zones = [] } = useZones();
  const { data: masjids } = useInstitutions({ type: 'masjid', pageSize: 100 });

  const { data, isLoading, isError, refetch } = useCampaigns({
    q: state.q,
    category: (state.filters.category as CampaignCategory) || '',
    fundType: (state.filters.fundType as FundType) || '',
    status: (state.filters.status as CampaignStatus) || '',
    zoneId: state.filters.zoneId || undefined,
    institutionId: state.filters.institutionId || undefined,
    zakatEligible: (state.filters.zakatEligible as ZakatEligibility) || '',
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    sortBy,
    page: state.page,
    pageSize: state.pageSize,
  });

  const columns = useMemo<ColumnDef<CampaignListItem, unknown>[]>(
    () => [
      {
        accessorKey: 'titleAm',
        header: t('campaigns.fields.title'),
        cell: ({ row }) => (
          <Link to={adminPath(`/fundraising/campaigns/${row.original.id}`)} className="font-medium hover:text-primary">
            {row.original.titleAm}
          </Link>
        ),
        meta: { label: t('campaigns.fields.title') },
      },
      {
        accessorKey: 'fundType',
        header: t('campaigns.fields.fundType'),
        cell: ({ row }) => <FundTypeChip fundType={row.original.fundType} />,
      },
      {
        id: 'progress',
        header: t('campaigns.fields.progress'),
        cell: ({ row }) => {
          const pct = row.original.goalAmount
            ? Math.min(100, Math.round((row.original.raisedAmount / row.original.goalAmount) * 100))
            : 0;
          return (
            <div className="min-w-[140px] space-y-1">
              <Progress value={pct} />
              <div className="flex justify-between text-[11px] text-muted-foreground">
                <MoneyText amount={row.original.raisedAmount} compact />
                <span>{pct}%</span>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'status',
        header: t('masjids.columns.status'),
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        accessorKey: 'zakatEligible',
        header: t('campaigns.fields.zakat'),
        cell: ({ row }) => <StatusBadge status={row.original.zakatEligible} />,
      },
    ],
    [t],
  );

  const filters = useMemo(
    () => [
      {
        id: 'category',
        label: t('campaigns.fields.category'),
        options: CATEGORIES.map((c) => ({ value: c, label: t(`campaigns.categories.${c}`) })),
      },
      {
        id: 'fundType',
        label: t('campaigns.fields.fundType'),
        options: FUNDS.map((f) => ({ value: f, label: t(`fundTypes.${f}`) })),
      },
      {
        id: 'status',
        label: t('masjids.columns.status'),
        options: STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) })),
      },
      ...(isSuperAdmin
        ? [
            {
              id: 'zoneId',
              label: t('registry.columns.zone'),
              options: zones.map((z) => ({
                value: z.id,
                label: locale === 'en' ? z.nameEn : z.nameAm,
              })),
            },
          ]
        : []),
      {
        id: 'institutionId',
        label: t('people.filters.institution'),
        options: (masjids?.items ?? []).map((m) => ({ value: m.id, label: m.nameAm })),
      },
      {
        id: 'zakatEligible',
        label: t('campaigns.fields.zakat'),
        options: (['not_applicable', 'pending_review', 'approved', 'rejected'] as const).map(
          (z) => ({ value: z, label: t(`status.${z}`) }),
        ),
      },
    ],
    [t, isSuperAdmin, zones, masjids, locale],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('nav.items.campaigns')}
        badge={<Badge variant="outline">{data?.total ?? 0}</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border bg-card p-0.5">
              <Button
                type="button"
                size="sm"
                variant={viewMode === 'cards' ? 'secondary' : 'ghost'}
                onClick={() => setViewMode('cards')}
              >
                <LayoutGrid className="h-4 w-4" />
                {t('campaigns.views.cards')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={viewMode === 'table' ? 'secondary' : 'ghost'}
                onClick={() => setViewMode('table')}
              >
                <Table2 className="h-4 w-4" />
                {t('registry.views.table')}
              </Button>
            </div>
            <Can permission="campaign.create">
              <Button asChild size="sm">
                <Link to={adminPath('/fundraising/campaigns/new')}>
                  <Plus className="h-4 w-4" />
                  {t('common.add')}
                </Link>
              </Button>
            </Can>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3 text-xs">
        <Input
          value={state.q}
          onChange={(e) => setState({ q: e.target.value, page: 1 })}
          placeholder={t('table.searchPlaceholder')}
          className="h-8 w-52 text-xs"
        />
        <div className="flex items-center gap-1.5">
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="h-8 w-36 text-xs" />
          <span>–</span>
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="h-8 w-36 text-xs" />
        </div>
        <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
          <SelectTrigger className="h-8 w-44 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">{t('campaigns.sort.newest')}</SelectItem>
            <SelectItem value="closest_goal">{t('campaigns.sort.closestGoal')}</SelectItem>
            <SelectItem value="ending_soon">{t('campaigns.sort.endingSoon')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {viewMode === 'table' ? (
        <DataTable
          columns={columns}
          data={data?.items ?? []}
          total={data?.total ?? 0}
          state={state}
          onStateChange={setState}
          isLoading={isLoading}
          isError={isError}
          onRetry={() => void refetch()}
          filters={filters}
          savedViewsKey="campaigns"
          exportName="campaigns"
          getRowId={(r) => r.id}
          mobileCard={(row) => (
            <Link to={adminPath(`/fundraising/campaigns/${row.id}`)} className="block space-y-1.5">
              <p className="font-semibold">{row.titleAm}</p>
              <FundTypeChip fundType={row.fundType} />
            </Link>
          )}
        />
      ) : isLoading ? (
        <LoadingSkeleton variant="page" />
      ) : (data?.items.length ?? 0) === 0 ? (
        <EmptyState title={t('table.emptyTitle')} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data?.items.map((camp) => {
            const Icon = CATEGORY_ICON[camp.category] ?? HandCoins;
            const pct = camp.goalAmount
              ? Math.min(100, Math.round((camp.raisedAmount / camp.goalAmount) * 100))
              : 0;
            return (
              <Link key={camp.id} to={adminPath(`/fundraising/campaigns/${camp.id}`)}>
                <Card className="flex h-full flex-col overflow-hidden transition-all hover:border-primary/40 hover:shadow-soft">
                  <div className="flex h-28 items-end justify-between bg-primary/10 p-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-background/90 text-primary shadow-sm">
                      <Icon className="h-5 w-5" />
                    </span>
                    <FundTypeChip fundType={camp.fundType} />
                  </div>
                  <div className="flex flex-1 flex-col justify-between space-y-3 p-4">
                    <div className="space-y-2">
                      <h3 className="line-clamp-2 font-semibold">{camp.titleAm}</h3>
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge status={camp.status} />
                        {camp.fundType === 'zakat' && <StatusBadge status={camp.zakatEligible} />}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Progress value={pct} />
                      <div className="flex items-center justify-between text-xs">
                        <MoneyText amount={camp.raisedAmount} className="font-semibold" />
                        <span className="text-muted-foreground">
                          {pct}% · {t('campaigns.daysLeft', { count: daysLeft(camp.endDate) })}
                        </span>
                      </div>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
