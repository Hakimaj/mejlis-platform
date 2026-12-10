import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, FileCheck2, Plus, Printer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import type { DonationStatus, FundType, Gateway } from '@/types';
import type { DonationListItem } from '@/types/api';
import { useCampaigns, useDonations } from '@/hooks/use-phase3-queries';
import { usePermissions } from '@/hooks/use-permissions';
import { useTableQueryState } from '@/components/common/data-table/use-table-query-state';
import { DataTable } from '@/components/common/data-table/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { FundTypeChip } from '@/components/common/FundTypeChip';
import { MoneyText } from '@/components/common/MoneyText';
import { DateText } from '@/components/common/DateText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { DonationDetailDrawer } from './DonationDetailDrawer';
import { OfflineDonationDialog } from './OfflineDonationDialog';
import { adminPath } from '@/lib/admin-path';

const FUNDS: FundType[] = ['zakat', 'sadaqah', 'waqf', 'emergency', 'membership'];
const GATEWAYS: Gateway[] = ['telebirr', 'chapa', 'arifpay', 'santimpay', 'cash', 'bank'];
const STATUSES: DonationStatus[] = ['pending', 'success', 'failed', 'refunded'];

export default function DonationsListPage() {
  const { t } = useTranslation();
  const { role } = usePermissions();
  const canRecordOffline = role === 'FINANCE_OFFICER' || role === 'SUPER_ADMIN';

  const [selected, setSelected] = useState<DonationListItem | null>(null);
  const [offlineOpen, setOfflineOpen] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [amountMin, setAmountMin] = useState('');
  const [amountMax, setAmountMax] = useState('');

  const filterIds = useMemo(() => ['campaignId', 'fundType', 'gateway', 'status', 'source'], []);
  const { state, setState } = useTableQueryState({ filterIds, defaultPageSize: 10 });
  const { data: campaigns } = useCampaigns({ pageSize: 100 });

  const { data, isLoading, isError, refetch } = useDonations({
    q: state.q,
    campaignId: state.filters.campaignId || undefined,
    fundType: (state.filters.fundType as FundType) || '',
    gateway: (state.filters.gateway as Gateway) || '',
    status: (state.filters.status as DonationStatus) || '',
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    amountMin: Number(amountMin) || undefined,
    amountMax: Number(amountMax) || undefined,
    source: (state.filters.source as 'public_site' | 'offline' | 'membership') || '',
    page: state.page,
    pageSize: state.pageSize,
  });

  const columns = useMemo<ColumnDef<DonationListItem, unknown>[]>(
    () => [
      {
        accessorKey: 'createdAt',
        header: t('donations.date'),
        cell: ({ row }) => <DateText value={row.original.createdAt} className="text-xs" />,
      },
      {
        accessorKey: 'campaignTitleAm',
        header: t('command.campaigns'),
        cell: ({ row }) => (
          <button
            type="button"
            className="text-left font-medium hover:text-primary"
            onClick={() => setSelected(row.original)}
          >
            {row.original.campaignTitleAm}
          </button>
        ),
      },
      {
        id: 'donor',
        header: t('donations.donor'),
        cell: ({ row }) => (
          <span className="text-xs">
            {row.original.isAnonymous
              ? t('dashboard.recentDonations.anonymous')
              : row.original.donorName ?? '—'}
          </span>
        ),
      },
      {
        accessorKey: 'amount',
        header: t('donations.amount'),
        cell: ({ row }) => <MoneyText amount={row.original.amount} className="font-semibold" />,
      },
      {
        accessorKey: 'fundType',
        header: t('campaigns.fields.fundType'),
        cell: ({ row }) => <FundTypeChip fundType={row.original.fundType} />,
      },
      {
        accessorKey: 'gateway',
        header: t('donations.gateway'),
        cell: ({ row }) => (
          <Badge variant="outline" className="uppercase text-[10px]">
            {row.original.gateway}
          </Badge>
        ),
      },
      {
        accessorKey: 'txRef',
        header: t('donations.txRef'),
        cell: ({ row }) => (
          <button
            type="button"
            className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground"
            onClick={async () => {
              await navigator.clipboard?.writeText(row.original.txRef);
              toast.success(t('registry.detail.linkCopied'));
            }}
          >
            <span>{row.original.txRef}</span>
            <Copy className="h-3 w-3" />
          </button>
        ),
      },
      {
        id: 'source',
        header: t('donations.source'),
        cell: ({ row }) => <Badge variant="outline">{row.original.source ?? 'offline'}</Badge>,
      },
      {
        accessorKey: 'status',
        header: t('masjids.columns.status'),
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
    ],
    [t],
  );

  const filters = useMemo(
    () => [
      {
        id: 'campaignId',
        label: t('command.campaigns'),
        options: (campaigns?.items ?? []).map((c) => ({ value: c.id, label: c.titleAm })),
      },
      {
        id: 'fundType',
        label: t('campaigns.fields.fundType'),
        options: FUNDS.map((f) => ({ value: f, label: t(`fundTypes.${f}`) })),
      },
      {
        id: 'gateway',
        label: t('donations.gateway'),
        options: GATEWAYS.map((g) => ({ value: g, label: g.toUpperCase() })),
      },
      {
        id: 'status',
        label: t('masjids.columns.status'),
        options: STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) })),
      },
      {
        id: 'source',
        label: t('donations.source'),
        options: [
          { value: 'public_site', label: t('donations.sources.publicSite') },
          { value: 'offline', label: t('donations.sources.offline') },
          { value: 'membership', label: t('donations.sources.membership') },
        ],
      },
    ],
    [t, campaigns],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('nav.items.donations')}
        actions={
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              {t('registry.detail.print')}
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to={adminPath('/fundraising/donations/reconcile')}>
                <FileCheck2 className="h-4 w-4" />
                {t('donations.reconcile')}
              </Link>
            </Button>
            {canRecordOffline && (
              <Button type="button" size="sm" onClick={() => setOfflineOpen(true)}>
                <Plus className="h-4 w-4" />
                {t('donations.recordOffline')}
              </Button>
            )}
          </div>
        }
      />

      {/* Per-fund-type breakdown bar (never mixed) */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {FUNDS.map((fund) => (
          <Card key={fund} className="flex items-center justify-between p-3.5">
            <FundTypeChip fundType={fund} />
            <MoneyText amount={data?.totalsByFund[fund] ?? 0} className="font-semibold" />
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3 text-xs">
        <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="h-8 w-36 text-xs" />
        <span>–</span>
        <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="h-8 w-36 text-xs" />
        <Input
          type="number"
          placeholder={t('registry.filters.min')}
          value={amountMin}
          onChange={(e) => setAmountMin(e.target.value)}
          className="h-8 w-24 text-xs"
        />
        <Input
          type="number"
          placeholder={t('registry.filters.max')}
          value={amountMax}
          onChange={(e) => setAmountMax(e.target.value)}
          className="h-8 w-24 text-xs"
        />
      </div>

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
        savedViewsKey="donations"
        exportName="donations"
        getRowId={(r) => r.id}
        mobileCard={(row) => (
          <button
            type="button"
            className="w-full space-y-1.5 text-left"
            onClick={() => setSelected(row)}
          >
            <div className="flex items-center justify-between">
              <FundTypeChip fundType={row.fundType} />
              <MoneyText amount={row.amount} className="font-semibold" />
            </div>
            <p className="text-sm font-medium">{row.campaignTitleAm}</p>
            <StatusBadge status={row.status} />
          </button>
        )}
      />

      <DonationDetailDrawer donation={selected} onOpenChange={(o) => !o && setSelected(null)} />
      <OfflineDonationDialog open={offlineOpen} onOpenChange={setOfflineOpen} />
    </div>
  );
}
