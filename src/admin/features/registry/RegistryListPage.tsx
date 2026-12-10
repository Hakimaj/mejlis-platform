import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  CopyCheck,
  Eye,
  FileSpreadsheet,
  Map as MapIcon,
  MoreHorizontal,
  Pencil,
  Plus,
  Table2,
  Trash2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import type { ApprovalStatus, InstitutionStatus, LandStatus } from '@/types';
import type { InstitutionListItem } from '@/types/api';
import {
  useCities,
  useInstitutions,
  useSubCities,
  useZones,
} from '@/hooks/use-api-queries';
import { useInstitutionMutations } from '@/hooks/use-registry-mutations';
import { usePermissions } from '@/hooks/use-permissions';
import { useUiStore } from '@/stores/ui';
import { useTableQueryState } from '@/components/common/data-table/use-table-query-state';
import { DataTable } from '@/components/common/data-table/DataTable';
import { DataTableColumnHeader } from '@/components/common/data-table/DataTableColumnHeader';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DateText } from '@/components/common/DateText';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Can } from '@/components/common/Can';
import { InstitutionMapView } from '@/components/common/map/InstitutionMapView';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { NotFoundPage } from '@/features/errors/NotFoundPage';
import { gregorianYearToEthiopian } from '@/lib/calendar';
import { computeInstitutionCompleteness } from '@/lib/completeness';
import { formatCount } from '@/lib/money';
import { institutionsApi } from '@/api/institutions';
import { CompletenessRing } from './CompletenessRing';
import { LandStatusBadge } from './LandStatusBadge';
import { getRegistryConfig } from './registryConfig';
import { ExcelImportDialog } from './import/ExcelImportDialog';

const STATUSES: InstitutionStatus[] = [
  'active',
  'inactive',
  'under_construction',
  'disputed',
  'ordered_to_demolish',
];
const LAND_STATUSES: LandStatus[] = ['has_map', 'no_map', 'waqf', 'purchased', 'rented', 'other'];
const APPROVALS: ApprovalStatus[] = ['draft', 'pending', 'approved', 'rejected'];

export default function RegistryListPage() {
  const { type: slug } = useParams();
  const config = getRegistryConfig(slug);
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { isSuperAdmin, can } = usePermissions();
  const zoneFilter = useUiStore((s) => s.zoneFilter);
  const locale = i18n.language === 'en' ? 'en' : 'am';

  const [viewMode, setViewMode] = useState<'table' | 'map'>('table');
  const [importOpen, setImportOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<InstitutionListItem | null>(null);
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');
  const [areaMin, setAreaMin] = useState('');
  const [areaMax, setAreaMax] = useState('');
  const [missingData, setMissingData] = useState(false);
  const [hasMapDoc, setHasMapDoc] = useState(false);

  const filterIds = useMemo(
    () => ['status', 'landStatus', 'approvalStatus', 'zoneId', 'cityId', 'subCityId'],
    [],
  );
  const { state, setState } = useTableQueryState({ filterIds, defaultPageSize: 10 });
  const effectiveZone = isSuperAdmin ? state.filters.zoneId || zoneFilter || undefined : undefined;
  const { data: zones = [] } = useZones();
  const { data: cities = [] } = useCities(effectiveZone, true);
  const { data: subCities = [] } = useSubCities(state.filters.cityId || undefined, true);
  const { remove, bulk } = useInstitutionMutations();

  const { data, isLoading, isError, refetch } = useInstitutions(
    {
      type: config?.type,
      q: state.q,
      page: viewMode === 'map' ? 1 : state.page,
      pageSize: viewMode === 'map' ? 200 : state.pageSize,
      sortBy: state.sortBy || 'nameAm',
      sortDir: state.sortDir,
      status: state.filters.status || undefined,
      landStatus: (state.filters.landStatus as LandStatus) || '',
      approvalStatus: (state.filters.approvalStatus as ApprovalStatus) || '',
      zoneId: effectiveZone,
      cityId: state.filters.cityId || undefined,
      subCityId: state.filters.subCityId || undefined,
      yearFrom: Number(yearFrom) || undefined,
      yearTo: Number(yearTo) || undefined,
      areaMin: Number(areaMin) || undefined,
      areaMax: Number(areaMax) || undefined,
      missingData,
      hasMapDoc,
    },
    Boolean(config),
  );

  const checkDuplicates = useCallback(
    async (row: InstitutionListItem) => {
      const matches = await institutionsApi.checkDuplicate({
        name: row.nameAm,
        subCityId: row.subCityId,
        excludeId: row.id,
      });
      if (matches.length === 0) toast.success(t('registry.duplicate.noneFound'));
      else toast.warning(t('registry.duplicate.foundCount', { count: matches.length }));
    },
    [t],
  );

  const columns = useMemo<ColumnDef<InstitutionListItem, unknown>[]>(
    () => [
      {
        id: 'index',
        header: t('registry.columns.no'),
        enableSorting: false,
        cell: ({ row }) => (
          <span className="tabular-nums text-xs text-muted-foreground">
            {(state.page - 1) * state.pageSize + row.index + 1}
          </span>
        ),
        size: 56,
      },
      {
        accessorKey: 'nameAm',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('masjids.columns.name')} />
        ),
        cell: ({ row }) => (
          <Link
            to={`/registry/${slug}/${row.original.id}`}
            className="block min-w-0 hover:text-primary"
          >
            <p className="truncate font-medium">{row.original.nameAm}</p>
            {row.original.nameEn && (
              <p className="truncate text-xs text-muted-foreground">{row.original.nameEn}</p>
            )}
          </Link>
        ),
        meta: { label: t('masjids.columns.name') },
        size: 210,
      },
      {
        accessorKey: 'zoneNameAm',
        header: t('registry.columns.zone'),
        enableSorting: false,
        cell: ({ row }) => <span className="text-xs">{row.original.zoneNameAm}</span>,
        meta: { label: t('registry.columns.zone') },
        size: 140,
      },
      {
        id: 'location',
        header: t('masjids.columns.location'),
        enableSorting: false,
        cell: ({ row }) => (
          <div className="text-xs">
            <p>{row.original.subCityNameAm ?? '—'}</p>
            <p className="text-muted-foreground">{row.original.kebele ?? '—'}</p>
          </div>
        ),
        meta: {
          label: t('masjids.columns.location'),
          exportValue: (r) => `${r.subCityNameAm ?? ''} / ${r.kebele ?? ''}`,
        },
        size: 140,
      },
      {
        accessorKey: 'areaSqm',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('masjids.columns.area')} />
        ),
        cell: ({ row }) =>
          row.original.areaSqm ? (
            <span className="tabular-nums text-xs">{formatCount(row.original.areaSqm)}</span>
          ) : (
            <span className="text-xs font-medium text-warning">{t('masjids.areaMissing')}</span>
          ),
        meta: { label: t('masjids.columns.area'), exportValue: (r) => r.areaSqm ?? '' },
        size: 100,
      },
      {
        accessorKey: 'yearFounded',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('masjids.columns.founded')} />
        ),
        cell: ({ row }) =>
          row.original.yearFounded ? (
            <span className="whitespace-nowrap text-xs">
              {t('masjids.yearBoth', {
                gregorian: row.original.yearFounded,
                ethiopian: gregorianYearToEthiopian(row.original.yearFounded),
              })}
            </span>
          ) : (
            '—'
          ),
        meta: { label: t('masjids.columns.founded'), exportValue: (r) => r.yearFounded ?? '' },
        size: 140,
      },
      {
        accessorKey: 'landStatus',
        header: t('masjids.columns.landHolding'),
        cell: ({ row }) => <LandStatusBadge status={row.original.landStatus} />,
        meta: {
          label: t('masjids.columns.landHolding'),
          exportValue: (r) => t(`registry.landStatuses.${r.landStatus}`),
        },
        size: 130,
      },
      {
        accessorKey: 'status',
        header: t('masjids.columns.status'),
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
        meta: { label: t('masjids.columns.status'), exportValue: (r) => t(`status.${r.status}`) },
        size: 130,
      },
      {
        accessorKey: 'approvalStatus',
        header: t('masjids.columns.approval'),
        cell: ({ row }) => <StatusBadge status={row.original.approvalStatus} />,
        meta: {
          label: t('masjids.columns.approval'),
          exportValue: (r) => t(`status.${r.approvalStatus}`),
        },
        size: 120,
      },
      {
        id: 'public',
        header: t('registry.publicProfile.visible'),
        enableSorting: false,
        cell: ({ row }) => {
          const ready = row.original.approvalStatus === 'approved' && row.original.status === 'active' &&
            typeof row.original.lat === 'number' && typeof row.original.lng === 'number';
          return (
            <Badge variant={row.original.publicVisible ? 'default' : ready ? 'outline' : 'secondary'}>
              {row.original.publicVisible ? t('registry.publicProfile.visible') : ready ? t('registry.publicProfile.hiddenReady') : t('registry.publicProfile.notReady')}
            </Badge>
          );
        },
        size: 140,
      },
      {
        id: 'completeness',
        header: t('registry.columns.completeness'),
        enableSorting: false,
        cell: ({ row }) => {
          const { percent } = computeInstitutionCompleteness(
            row.original,
            row.original.documentCount ?? 0,
          );
          return <CompletenessRing percent={percent} />;
        },
        size: 96,
      },
      {
        accessorKey: 'updatedAt',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('registry.columns.updatedAt')} />
        ),
        cell: ({ row }) => <DateText value={row.original.updatedAt} className="text-xs" />,
        size: 130,
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={t('common.actions')}>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => navigate(`/registry/${slug}/${row.original.id}`)}>
                <Eye className="mr-2 h-4 w-4" />
                {t('registry.actions.view')}
              </DropdownMenuItem>
              {can('institution.edit') && (
                <DropdownMenuItem
                  onSelect={() => navigate(`/registry/${slug}/${row.original.id}/edit`)}
                >
                  <Pencil className="mr-2 h-4 w-4" />
                  {t('common.edit')}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={() => void checkDuplicates(row.original)}>
                <CopyCheck className="mr-2 h-4 w-4" />
                {t('registry.actions.checkDuplicate')}
              </DropdownMenuItem>
              {can('institution.edit') && (
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onSelect={() => setDeleteTarget(row.original)}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {t('common.delete')}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ),
        size: 52,
      },
    ],
    [t, slug, state.page, state.pageSize, can, navigate, checkDuplicates, setDeleteTarget],
  );

  const filters = useMemo(
    () => [
      ...(isSuperAdmin
        ? [
            {
              id: 'zoneId',
              label: t('registry.columns.zone'),
              options: zones.map((z) => ({ value: z.id, label: locale === 'en' ? z.nameEn : z.nameAm })),
            },
          ]
        : []),
      {
        id: 'cityId',
        label: t('registry.filters.city'),
        options: cities
          .filter((c) => !effectiveZone || c.zoneId === effectiveZone)
          .map((c) => ({ value: c.id, label: locale === 'en' ? c.nameEn : c.nameAm })),
      },
      {
        id: 'subCityId',
        label: t('masjids.filters.subCity'),
        options: subCities.map((sc) => ({
          value: sc.id,
          label: locale === 'en' ? sc.nameEn : sc.nameAm,
        })),
      },
      {
        id: 'status',
        label: t('masjids.filters.status'),
        options: STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) })),
      },
      {
        id: 'landStatus',
        label: t('masjids.filters.landStatus'),
        options: LAND_STATUSES.map((s) => ({ value: s, label: t(`registry.landStatuses.${s}`) })),
      },
      {
        id: 'approvalStatus',
        label: t('masjids.columns.approval'),
        options: APPROVALS.map((s) => ({ value: s, label: t(`status.${s}`) })),
      },
    ],
    [t, isSuperAdmin, zones, cities, subCities, effectiveZone, locale],
  );

  if (!config) return <NotFoundPage />;

  return (
    <div className="space-y-4">
      <PageHeader
        title={t(config.navKey)}
        badge={<Badge variant="outline">{data?.total ?? 0}</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border bg-card p-0.5">
              <Button
                type="button"
                size="sm"
                variant={viewMode === 'table' ? 'secondary' : 'ghost'}
                onClick={() => setViewMode('table')}
              >
                <Table2 className="h-4 w-4" />
                {t('registry.views.table')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={viewMode === 'map' ? 'secondary' : 'ghost'}
                onClick={() => setViewMode('map')}
              >
                <MapIcon className="h-4 w-4" />
                {t('registry.views.map')}
              </Button>
            </div>
            <Can permission="institution.create">
              <Button type="button" variant="outline" size="sm" onClick={() => setImportOpen(true)}>
                <FileSpreadsheet className="h-4 w-4" />
                {t('import.button')}
              </Button>
              <Button asChild size="sm">
                <Link to={`/registry/${slug}/new`}>
                  <Plus className="h-4 w-4" />
                  {t('common.add')}
                </Link>
              </Button>
            </Can>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground">{t('registry.filters.yearRange')}:</span>
          <Input
            type="number"
            placeholder={t('registry.filters.from')}
            value={yearFrom}
            onChange={(e) => setYearFrom(e.target.value)}
            className="h-8 w-20 text-xs"
          />
          <span>–</span>
          <Input
            type="number"
            placeholder={t('registry.filters.to')}
            value={yearTo}
            onChange={(e) => setYearTo(e.target.value)}
            className="h-8 w-20 text-xs"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground">{t('registry.filters.areaRange')}:</span>
          <Input
            type="number"
            placeholder={t('registry.filters.min')}
            value={areaMin}
            onChange={(e) => setAreaMin(e.target.value)}
            className="h-8 w-20 text-xs"
          />
          <span>–</span>
          <Input
            type="number"
            placeholder={t('registry.filters.max')}
            value={areaMax}
            onChange={(e) => setAreaMax(e.target.value)}
            className="h-8 w-20 text-xs"
          />
        </div>
        <label className="flex cursor-pointer items-center gap-2">
          <Switch checked={missingData} onCheckedChange={setMissingData} />
          <span>{t('registry.filters.missingData')}</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <Switch checked={hasMapDoc} onCheckedChange={setHasMapDoc} />
          <span>{t('registry.filters.hasMapDoc')}</span>
        </label>
      </div>

      {viewMode === 'map' ? (
        <InstitutionMapView items={data?.items ?? []} typeSlug={slug!} />
      ) : (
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
          searchPlaceholder={t('table.searchPlaceholder')}
          savedViewsKey={`registry-${slug}`}
          exportName={slug!}
          getRowId={(r) => r.id}
          renderBulkActions={(selected, clear) =>
            can('institution.edit') && (
              <>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button type="button" size="sm" variant="outline">
                      {t('registry.bulk.changeStatus')}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {STATUSES.map((nextStatus) => (
                      <DropdownMenuItem
                        key={nextStatus}
                        onSelect={async () => {
                          await bulk.mutateAsync({
                            ids: selected.map((r) => r.id),
                            action: 'change_status',
                            status: nextStatus,
                          });
                          clear();
                          toast.success(t('registry.bulk.statusUpdated'));
                        }}
                      >
                        {t(`status.${nextStatus}`)}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button type="button" size="sm" variant="outline" onClick={async () => {
                  await bulk.mutateAsync({ ids: selected.map((row) => row.id), action: 'make_public' });
                  clear();
                  toast.success(t('registry.publicProfile.madePublic'));
                }}>
                  {t('registry.publicProfile.makePublic')}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={async () => {
                  await bulk.mutateAsync({ ids: selected.map((row) => row.id), action: 'hide_public' });
                  clear();
                  toast.success(t('registry.publicProfile.hidden'));
                }}>
                  {t('registry.publicProfile.hidePublic')}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    await bulk.mutateAsync({
                      ids: selected.map((r) => r.id),
                      action: 'submit_approval',
                    });
                    clear();
                    toast.success(t('registry.bulk.submitted'));
                  }}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {t('registry.bulk.submitApproval')}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={async () => {
                    await bulk.mutateAsync({ ids: selected.map((r) => r.id), action: 'delete' });
                    clear();
                    toast.success(t('registry.bulk.deleted'));
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                  {t('common.delete')}
                </Button>
              </>
            )
          }
          mobileCard={(row) => (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <Link to={`/registry/${slug}/${row.id}`} className="min-w-0 font-semibold">
                  {row.nameAm}
                </Link>
                <StatusBadge status={row.approvalStatus} />
              </div>
              <p className="text-xs text-muted-foreground">
                {row.zoneNameAm} · {row.subCityNameAm ?? '—'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <StatusBadge status={row.status} />
                <LandStatusBadge status={row.landStatus} />
              </div>
            </div>
          )}
        />
      )}

      <ExcelImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        defaultType={config.type}
        existingItems={data?.items ?? []}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(next) => !next && setDeleteTarget(null)}
        title={t('registry.deleteConfirm.title')}
        description={t('registry.deleteConfirm.description', { name: deleteTarget?.nameAm ?? '' })}
        destructive
        loading={remove.isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await remove.mutateAsync(deleteTarget.id);
          setDeleteTarget(null);
          toast.success(t('registry.deletedToast'));
        }}
      />
    </div>
  );
}
