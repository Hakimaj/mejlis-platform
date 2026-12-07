import { useMemo, useState } from 'react';
import { AlertTriangle, Globe2, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import type { ApprovalStatus } from '@/types';
import type { ExpenseListItem } from '@/types/api';
import { useCampaigns, useExpenses } from '@/hooks/use-phase3-queries';
import { usePhase3Mutations } from '@/hooks/use-phase3-mutations';
import { usePermissions } from '@/hooks/use-permissions';
import { EXPENSE_APPROVAL_THRESHOLD } from '@/mocks/handlers/expenses';
import { useTableQueryState } from '@/components/common/data-table/use-table-query-state';
import { DataTable } from '@/components/common/data-table/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { FundTypeChip } from '@/components/common/FundTypeChip';
import { MoneyText } from '@/components/common/MoneyText';
import { DateText } from '@/components/common/DateText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Can } from '@/components/common/Can';
import { FileUploader } from '@/components/common/FileUploader';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const EXPENSE_CATEGORIES = [
  'construction_materials',
  'labor',
  'food',
  'transport',
  'administrative',
  'other',
];

const ZAKAT_INELIGIBLE_CATEGORIES = new Set(['administrative', 'other', 'construction_materials']);

export default function ExpensesPage() {
  const { t } = useTranslation();
  const { role } = usePermissions();
  const canPublish = role === 'FINANCE_OFFICER' || role === 'SUPER_ADMIN';

  const filterIds = useMemo(() => ['campaignId', 'category', 'approvalStatus'], []);
  const { state, setState } = useTableQueryState({ filterIds, defaultPageSize: 10 });
  const { data: campaigns } = useCampaigns({ pageSize: 100 });
  const { data, isLoading, isError, refetch } = useExpenses({
    campaignId: state.filters.campaignId || undefined,
    category: state.filters.category || undefined,
    approvalStatus: (state.filters.approvalStatus as ApprovalStatus) || '',
    page: state.page,
    pageSize: state.pageSize,
  });
  const { createExpense, publishExpenseReport } = usePhase3Mutations();

  const [open, setOpen] = useState(false);
  const [campaignId, setCampaignId] = useState('camp-01');
  const [category, setCategory] = useState('food');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [receiptUrl, setReceiptUrl] = useState<string | undefined>();

  const selectedCampaign = campaigns?.items.find((c) => c.id === campaignId);
  const zakatWarning =
    selectedCampaign?.fundType === 'zakat' && ZAKAT_INELIGIBLE_CATEGORIES.has(category);
  const receiptRequired = Number(amount) > EXPENSE_APPROVAL_THRESHOLD;

  const columns = useMemo<ColumnDef<ExpenseListItem, unknown>[]>(
    () => [
      {
        accessorKey: 'date',
        header: t('donations.date'),
        cell: ({ row }) => <DateText value={row.original.date} className="text-xs" />,
      },
      {
        accessorKey: 'campaignTitleAm',
        header: t('command.campaigns'),
        cell: ({ row }) => (
          <div className="space-y-1">
            <p className="font-medium">{row.original.campaignTitleAm}</p>
            <FundTypeChip fundType={row.original.fundType} />
          </div>
        ),
      },
      {
        accessorKey: 'category',
        header: t('campaigns.fields.category'),
        cell: ({ row }) => (
          <span className="text-xs">
            {t(`expenses.categories.${row.original.category}`, {
              defaultValue: row.original.category,
            })}
          </span>
        ),
      },
      {
        accessorKey: 'description',
        header: t('campaigns.fields.description'),
      },
      {
        accessorKey: 'amount',
        header: t('donations.amount'),
        cell: ({ row }) => <MoneyText amount={row.original.amount} className="font-semibold" />,
      },
      {
        accessorKey: 'approvalStatus',
        header: t('masjids.columns.approval'),
        cell: ({ row }) => <StatusBadge status={row.original.approvalStatus ?? 'approved'} />,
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
        id: 'category',
        label: t('campaigns.fields.category'),
        options: EXPENSE_CATEGORIES.map((c) => ({
          value: c,
          label: t(`expenses.categories.${c}`),
        })),
      },
      {
        id: 'approvalStatus',
        label: t('masjids.columns.approval'),
        options: (['approved', 'pending', 'rejected'] as const).map((s) => ({
          value: s,
          label: t(`status.${s}`),
        })),
      },
    ],
    [t, campaigns],
  );

  const submit = async () => {
    const num = Number(amount);
    if (!campaignId || !num || num <= 0 || !description.trim()) return;
    if (receiptRequired && !receiptUrl) {
      toast.error(t('expenses.receiptRequiredError'));
      return;
    }
    await createExpense.mutateAsync({
      campaignId,
      category,
      amount: num,
      date,
      description: description.trim(),
      receiptUrl,
    });
    toast.success(t('expenses.createdToast'));
    setAmount('');
    setDescription('');
    setReceiptUrl(undefined);
    setOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('nav.items.expenses')}
        actions={
          <div className="flex flex-wrap gap-2">
            {canPublish && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={async () => {
                  await publishExpenseReport.mutateAsync();
                  toast.success(t('expenses.reportPublished'));
                }}
              >
                <Globe2 className="h-4 w-4" />
                {t('expenses.publishReport')}
              </Button>
            )}
            <Can permission="expense.create">
              <Button type="button" size="sm" onClick={() => setOpen(true)}>
                <Plus className="h-4 w-4" />
                {t('common.add')}
              </Button>
            </Can>
          </div>
        }
      />

      {/* Per-campaign funds overview (Zakat kept visually distinct) */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(data?.overviews ?? []).slice(0, 6).map((ov) => (
          <Card key={ov.campaignId} className="space-y-2 p-4 text-xs">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold line-clamp-1">{ov.titleAm}</p>
              <FundTypeChip fundType={ov.fundType} />
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div>
                <p className="text-muted-foreground">{t('campaigns.raised')}</p>
                <MoneyText amount={ov.raised} compact className="font-semibold" />
              </div>
              <div>
                <p className="text-muted-foreground">{t('expenses.spent')}</p>
                <MoneyText amount={ov.spent} compact className="font-semibold" />
              </div>
              <div>
                <p className="text-muted-foreground">{t('expenses.balance')}</p>
                <MoneyText amount={ov.balance} compact className="font-semibold text-primary" />
              </div>
            </div>
          </Card>
        ))}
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
        savedViewsKey="expenses"
        exportName="expenses"
        getRowId={(r) => r.id}
        mobileCard={(row) => (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <FundTypeChip fundType={row.fundType} />
              <MoneyText amount={row.amount} className="font-semibold" />
            </div>
            <p className="text-sm font-medium">{row.description}</p>
            <StatusBadge status={row.approvalStatus ?? 'approved'} />
          </div>
        )}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('expenses.createTitle')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium">{t('command.campaigns')}</label>
              <Select value={campaignId} onValueChange={setCampaignId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(campaigns?.items ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.titleAm}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">{t('campaigns.fields.category')}</label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {EXPENSE_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>{t(`expenses.categories.${c}`)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">{t('donations.amount')}</label>
                <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
            </div>

            {zakatWarning && (
              <Alert variant="warning">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="text-xs">
                  {t('expenses.zakatCategoryWarning')}
                </AlertDescription>
              </Alert>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium">{t('donations.date')}</label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{t('campaigns.fields.description')}</label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                {t('expenses.receipt')} {receiptRequired ? `(${t('expenses.receiptRequired')})` : ''}
              </label>
              <FileUploader
                onChange={(f) => {
                  if (f) setReceiptUrl(`/mock/receipts/${f.name}`);
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              disabled={!amount || !description.trim() || createExpense.isPending}
              onClick={() => void submit()}
            >
              {t('common.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
