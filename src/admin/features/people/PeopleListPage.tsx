import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Network, Plus, Table2, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import type { PositionBody } from '@/types';
import type { PersonListItem } from '@/types/api';
import { useInstitutions, usePeople, useZones } from '@/hooks/use-api-queries';
import { usePeopleMutations } from '@/hooks/use-people-mutations';
import { usePermissions } from '@/hooks/use-permissions';
import { useTableQueryState } from '@/components/common/data-table/use-table-query-state';
import { DataTable } from '@/components/common/data-table/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { PhoneText } from '@/components/common/PhoneText';
import { Can } from '@/components/common/Can';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PersonFormDialog } from './PersonFormDialog';
import { OrgChartView } from './OrgChartView';

const BODIES: PositionBody[] = [
  'zone_executive',
  'ulama_council',
  'youth',
  'women',
  'scholars',
  'sharia_court',
  'masjid_committee',
];

function routeBodyDefault(pathname: string): PositionBody | '' {
  if (pathname.endsWith('/zone-executives')) return 'zone_executive';
  if (pathname.endsWith('/ulama') || pathname.endsWith('/ulama-council')) return 'ulama_council';
  if (pathname.endsWith('/youth-women')) return 'youth';
  if (pathname.endsWith('/scholars')) return 'scholars';
  if (pathname.endsWith('/sharia-judges')) return 'sharia_court';
  return '';
}

export default function PeopleListPage() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const { can } = usePermissions();
  const locale = i18n.language === 'en' ? 'en' : 'am';
  const presetBody = routeBodyDefault(location.pathname);

  const [viewMode, setViewMode] = useState<'table' | 'org'>('table');
  const [createOpen, setCreateOpen] = useState(false);
  const [titleFilter, setTitleFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<PersonListItem | null>(null);

  const filterIds = useMemo(() => ['body', 'zoneId', 'institutionId', 'isActive', 'hasContact'], []);
  const { state, setState } = useTableQueryState({ filterIds, defaultPageSize: 10 });
  const activeBody = (state.filters.body as PositionBody) || presetBody;

  const { data: zones = [] } = useZones();
  const { data: masjids } = useInstitutions({ type: 'masjid', pageSize: 100 });
  const { removePerson } = usePeopleMutations();

  const { data, isLoading, isError, refetch } = usePeople({
    q: state.q,
    body: activeBody,
    title: titleFilter || undefined,
    zoneId: state.filters.zoneId || undefined,
    institutionId: state.filters.institutionId || undefined,
    isActive: (state.filters.isActive as 'true' | 'false') || '',
    hasContact: (state.filters.hasContact as 'true' | 'false') || '',
    page: viewMode === 'org' ? 1 : state.page,
    pageSize: viewMode === 'org' ? 200 : state.pageSize,
  });

  const columns = useMemo<ColumnDef<PersonListItem, unknown>[]>(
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
        accessorKey: 'fullName',
        header: t('people.fields.fullName'),
        cell: ({ row }) => (
          <Link to={`/people/${row.original.id}`} className="font-medium hover:text-primary">
            {row.original.fullName}
          </Link>
        ),
        meta: { label: t('people.fields.fullName') },
        size: 200,
      },
      {
        id: 'positions',
        header: t('people.fields.positions'),
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {row.original.positions.map((pos) => (
              <Badge key={pos.id} variant={pos.isActive ? 'secondary' : 'outline'} className="text-[11px]">
                {pos.title}
                {pos.zoneNameAm ? ` · ${pos.zoneNameAm}` : ''}
              </Badge>
            ))}
          </div>
        ),
        meta: {
          label: t('people.fields.positions'),
          exportValue: (r) => r.positions.map((p) => p.title).join('; '),
        },
        size: 260,
      },
      {
        id: 'phone',
        header: t('people.fields.phone'),
        enableSorting: false,
        cell: ({ row }) => <PhoneText phone={row.original.phone} personId={row.original.id} />,
        size: 170,
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) =>
          can('person.edit') ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t('common.delete')}
              onClick={() => setDeleteTarget(row.original)}
            >
              <Trash2 className="h-4 w-4 text-muted-foreground" />
            </Button>
          ) : null,
        size: 52,
      },
    ],
    [t, state.page, state.pageSize, can],
  );

  const filters = useMemo(
    () => [
      {
        id: 'body',
        label: t('people.filters.body'),
        options: BODIES.map((b) => ({ value: b, label: t(`people.bodies.${b}`) })),
      },
      {
        id: 'zoneId',
        label: t('registry.columns.zone'),
        options: zones.map((z) => ({ value: z.id, label: locale === 'en' ? z.nameEn : z.nameAm })),
      },
      {
        id: 'institutionId',
        label: t('people.filters.institution'),
        options: (masjids?.items ?? []).map((m) => ({ value: m.id, label: m.nameAm })),
      },
      {
        id: 'isActive',
        label: t('masjids.columns.status'),
        options: [
          { value: 'true', label: t('status.active') },
          { value: 'false', label: t('status.inactive') },
        ],
      },
      {
        id: 'hasContact',
        label: t('people.filters.contact'),
        options: [
          { value: 'true', label: t('people.filters.hasContact') },
          { value: 'false', label: t('people.filters.noContact') },
        ],
      },
    ],
    [t, zones, masjids, locale],
  );

  const showOrgToggle =
    activeBody === 'zone_executive' || activeBody === 'ulama_council' || viewMode === 'org';

  return (
    <div className="space-y-4">
      <PageHeader
        title={presetBody ? t(`people.bodies.${presetBody}`) : t('nav.items.peopleAll')}
        badge={<Badge variant="outline">{data?.total ?? 0}</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {showOrgToggle && (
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
                  variant={viewMode === 'org' ? 'secondary' : 'ghost'}
                  onClick={() => setViewMode('org')}
                >
                  <Network className="h-4 w-4" />
                  {t('people.orgChart')}
                </Button>
              </div>
            )}
            <Can permission="person.create">
              <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                {t('common.add')}
              </Button>
            </Can>
          </div>
        }
      />

      {viewMode === 'org' ? (
        <OrgChartView items={data?.items ?? []} bodyFilter={activeBody || undefined} />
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
          toolbarActions={
            <Input
              value={titleFilter}
              onChange={(e) => setTitleFilter(e.target.value)}
              placeholder={t('people.filters.titlePlaceholder')}
              className="h-9 w-40 text-xs"
            />
          }
          savedViewsKey="people-list"
          exportName="people"
          getRowId={(r) => r.id}
          mobileCard={(row) => (
            <div className="space-y-2">
              <Link to={`/people/${row.id}`} className="font-semibold">
                {row.fullName}
              </Link>
              <div className="flex flex-wrap gap-1">
                {row.positions.map((pos) => (
                  <Badge key={pos.id} variant="secondary" className="text-[11px]">
                    {pos.title}
                  </Badge>
                ))}
              </div>
              <PhoneText phone={row.phone} personId={row.id} className="text-xs" />
            </div>
          )}
        />
      )}

      <PersonFormDialog open={createOpen} onOpenChange={setCreateOpen} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(next) => !next && setDeleteTarget(null)}
        title={t('people.deleteConfirm.title')}
        description={t('people.deleteConfirm.description', { name: deleteTarget?.fullName ?? '' })}
        destructive
        loading={removePerson.isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await removePerson.mutateAsync(deleteTarget.id);
          setDeleteTarget(null);
          toast.success(t('people.deletedToast'));
        }}
      />
    </div>
  );
}
