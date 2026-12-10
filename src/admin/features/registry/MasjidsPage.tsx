import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ColumnDef } from '@tanstack/react-table';
import type { InstitutionListItem } from '@/types/api';
import type { InstitutionStatus, LandStatus } from '@/types';
import { useInstitutions, useSubCities } from '@/hooks/use-api-queries';
import { usePermissions } from '@/hooks/use-permissions';
import { useUiStore } from '@/stores/ui';
import { useTableQueryState } from '@/components/common/data-table/use-table-query-state';
import { DataTable } from '@/components/common/data-table/DataTable';
import { DataTableColumnHeader } from '@/components/common/data-table/DataTableColumnHeader';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { LandStatusBadge } from './LandStatusBadge';
import { gregorianYearToEthiopian } from '@/lib/calendar';
import { formatCount } from '@/lib/money';

const STATUSES: InstitutionStatus[] = [
  'active',
  'inactive',
  'under_construction',
  'disputed',
  'ordered_to_demolish',
];

const LAND_STATUSES: LandStatus[] = [
  'has_map',
  'no_map',
  'waqf',
  'purchased',
  'rented',
  'other',
];

export default function MasjidsPage() {
  const { t, i18n } = useTranslation();
  const { isSuperAdmin } = usePermissions();
  const zoneFilter = useUiStore((state) => state.zoneFilter);
  const [searchParams] = useSearchParams();
  const createRequested = searchParams.get('action') === 'create';

  const filterIds = useMemo(() => ['status', 'landStatus', 'subCityId'], []);
  const { state, setState } = useTableQueryState({ filterIds, defaultPageSize: 10 });
  const subCityCityId =
    !isSuperAdmin || !zoneFilter || zoneFilter === 'z-bahirdar' ? 'c-bahirdar' : undefined;
  const { data: subCities } = useSubCities(subCityCityId);

  const { data, isLoading, isError, refetch } = useInstitutions({
    type: 'masjid',
    q: state.q,
    page: state.page,
    pageSize: state.pageSize,
    sortBy: state.sortBy || 'nameAm',
    sortDir: state.sortDir,
    status: state.filters.status || undefined,
    landStatus: (state.filters.landStatus as LandStatus) || '',
    subCityId: state.filters.subCityId || undefined,
    zoneId: isSuperAdmin ? (zoneFilter ?? undefined) : undefined,
  });

  const locale = i18n.language === 'en' ? 'en' : 'am';

  const columns = useMemo<ColumnDef<InstitutionListItem, unknown>[]>(
    () => [
      {
        accessorKey: 'nameAm',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('masjids.columns.name')} />
        ),
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate font-medium">{row.original.nameAm}</p>
            {row.original.nameEn && (
              <p className="truncate text-xs text-muted-foreground">{row.original.nameEn}</p>
            )}
          </div>
        ),
        meta: { label: t('masjids.columns.name') },
        size: 220,
      },
      {
        id: 'location',
        accessorFn: (row) => `${row.subCityNameAm ?? ''} ${row.kebele ?? ''}`,
        header: t('masjids.columns.location'),
        enableSorting: false,
        cell: ({ row }) => (
          <div className="text-sm">
            <p>{row.original.subCityNameAm ?? '—'}</p>
            <p className="text-xs text-muted-foreground">{row.original.kebele ?? '—'}</p>
          </div>
        ),
        meta: {
          label: t('masjids.columns.location'),
          exportValue: (row) => `${row.subCityNameAm ?? ''} / ${row.kebele ?? ''}`,
        },
        size: 160,
      },
      {
        accessorKey: 'areaSqm',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('masjids.columns.area')} />
        ),
        cell: ({ row }) =>
          row.original.areaSqm ? (
            <span className="tabular-nums">{formatCount(row.original.areaSqm)}</span>
          ) : (
            <span className="text-xs font-medium text-warning">{t('masjids.areaMissing')}</span>
          ),
        meta: {
          label: t('masjids.columns.area'),
          exportValue: (row) => row.areaSqm ?? '',
        },
        size: 110,
      },
      {
        accessorKey: 'landStatus',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('masjids.columns.landHolding')} />
        ),
        cell: ({ row }) => <LandStatusBadge status={row.original.landStatus} />,
        meta: {
          label: t('masjids.columns.landHolding'),
          exportValue: (row) => t(`registry.landStatuses.${row.landStatus}`),
        },
        size: 150,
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
        meta: {
          label: t('masjids.columns.founded'),
          exportValue: (row) => row.yearFounded ?? '',
        },
        size: 150,
      },
      {
        accessorKey: 'status',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('masjids.columns.status')} />
        ),
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
        meta: {
          label: t('masjids.columns.status'),
          exportValue: (row) => t(`status.${row.status}`),
        },
        size: 160,
      },
      {
        accessorKey: 'approvalStatus',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('masjids.columns.approval')} />
        ),
        cell: ({ row }) => <StatusBadge status={row.original.approvalStatus} />,
        meta: {
          label: t('masjids.columns.approval'),
          exportValue: (row) => t(`status.${row.approvalStatus}`),
        },
        size: 130,
      },
    ],
    [t],
  );

  const filters = useMemo(
    () => [
      {
        id: 'status',
        label: t('masjids.filters.status'),
        options: STATUSES.map((status) => ({ value: status, label: t(`status.${status}`) })),
      },
      {
        id: 'landStatus',
        label: t('masjids.filters.landStatus'),
        options: LAND_STATUSES.map((status) => ({
          value: status,
          label: t(`registry.landStatuses.${status}`),
        })),
      },
      {
        id: 'subCityId',
        label: t('masjids.filters.subCity'),
        options: (subCities ?? []).map((subCity) => ({
          value: subCity.id,
          label: locale === 'en' ? subCity.nameEn : subCity.nameAm,
        })),
      },
    ],
    [t, subCities, locale],
  );

  const mobileCard = (row: InstitutionListItem) => (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold">{row.nameAm}</p>
          <p className="text-xs text-muted-foreground">
            {row.subCityNameAm ?? '—'} · {row.kebele ?? '—'}
          </p>
        </div>
        <StatusBadge status={row.approvalStatus} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={row.status} />
        <LandStatusBadge status={row.landStatus} />
      </div>
      <div className="flex flex-wrap justify-between gap-2 border-t pt-2 text-xs text-muted-foreground">
        <span>{t('masjids.columns.area')}: {row.areaSqm ? formatCount(row.areaSqm) : t('masjids.areaMissing')}</span>
        <span>
          {t('masjids.columns.founded')}:{' '}
          {row.yearFounded
            ? t('masjids.yearBoth', {
                gregorian: row.yearFounded,
                ethiopian: gregorianYearToEthiopian(row.yearFounded),
              })
            : '—'}
        </span>
      </div>
    </div>
  );

  return (
    <div>
      <PageHeader
        title={t('nav.items.masjids')}
        description={t('masjids.subtitle')}
        badge={
          <Badge variant="outline" className="gap-1.5">
            {t('masjids.previewBadge')}
          </Badge>
        }
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setState({ filters: { landStatus: 'no_map' }, page: 1 })}
          >
            {t('dashboard.stats.withoutMap')}
          </Button>
        }
      />

      <div className="space-y-4">
        {createRequested && (
          <Alert>
            <Info />
            <AlertDescription>{t('masjids.createNotice')}</AlertDescription>
          </Alert>
        )}
        <Alert>
          <Info />
          <AlertDescription>{t('masjids.previewNotice')}</AlertDescription>
        </Alert>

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
          savedViewsKey="masjids"
          exportName={t('masjids.exportName')}
          mobileCard={mobileCard}
          emptyTitle={t('masjids.emptyTitle')}
          emptyDescription={t('masjids.emptyDescription')}
          getRowId={(row) => row.id}
        />
      </div>
    </div>
  );
}
