import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Plus, Table2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ColumnDef } from '@tanstack/react-table';
import type { Event, EventStatus } from '@/types';
import { useEvents } from '@/hooks/use-phase3-queries';
import { useTableQueryState } from '@/components/common/data-table/use-table-query-state';
import { DataTable } from '@/components/common/data-table/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { DateText } from '@/components/common/DateText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { MoneyText } from '@/components/common/MoneyText';
import { Can } from '@/components/common/Can';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EventCalendarView } from './EventCalendarView';
import { EventFormDialog } from './EventFormDialog';

const STATUSES: EventStatus[] = ['draft', 'published', 'cancelled', 'completed'];

export default function EventsListPage() {
  const { t } = useTranslation();
  const [viewMode, setViewMode] = useState<'calendar' | 'table'>('calendar');
  const [createOpen, setCreateOpen] = useState(false);

  const filterIds = useMemo(() => ['status'], []);
  const { state, setState } = useTableQueryState({ filterIds, defaultPageSize: 20 });
  const { data, isLoading, isError, refetch } = useEvents({
    q: state.q,
    status: (state.filters.status as EventStatus) || '',
    page: state.page,
    pageSize: state.pageSize,
  });

  const columns = useMemo<ColumnDef<Event, unknown>[]>(
    () => [
      {
        accessorKey: 'titleAm',
        header: t('campaigns.fields.title'),
        cell: ({ row }) => (
          <Link to={`/events/${row.original.id}`} className="font-medium hover:text-primary">
            {row.original.titleAm}
          </Link>
        ),
      },
      {
        accessorKey: 'startDateTime',
        header: t('donations.date'),
        cell: ({ row }) => <DateText value={row.original.startDateTime} withTime className="text-xs" />,
      },
      {
        accessorKey: 'location',
        header: t('dashboard.events.location'),
      },
      {
        id: 'price',
        header: t('events.price'),
        cell: ({ row }) =>
          row.original.isPaid && row.original.price ? (
            <MoneyText amount={row.original.price} />
          ) : (
            <Badge variant="muted">{t('status.free')}</Badge>
          ),
      },
      {
        id: 'registered',
        header: t('nav.items.registrations'),
        cell: ({ row }) => (
          <span className="tabular-nums text-xs">
            {row.original.registeredCount}
            {row.original.capacity ? ` / ${row.original.capacity}` : ''}
          </span>
        ),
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
        id: 'status',
        label: t('masjids.columns.status'),
        options: STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) })),
      },
    ],
    [t],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('nav.items.events')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border bg-card p-0.5">
              <Button
                type="button"
                size="sm"
                variant={viewMode === 'calendar' ? 'secondary' : 'ghost'}
                onClick={() => setViewMode('calendar')}
              >
                <CalendarDays className="h-4 w-4" />
                {t('topbar.calendar')}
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
            <Can permission="event.create">
              <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                {t('common.add')}
              </Button>
            </Can>
          </div>
        }
      />

      {viewMode === 'calendar' ? (
        <EventCalendarView events={data?.items ?? []} />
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
          savedViewsKey="events"
          exportName="events"
          getRowId={(r) => r.id}
          mobileCard={(row) => (
            <Link to={`/events/${row.id}`} className="block space-y-1.5">
              <p className="font-semibold">{row.titleAm}</p>
              <DateText value={row.startDateTime} withTime className="text-xs text-muted-foreground" />
              <StatusBadge status={row.status} />
            </Link>
          )}
        />
      )}

      <EventFormDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
