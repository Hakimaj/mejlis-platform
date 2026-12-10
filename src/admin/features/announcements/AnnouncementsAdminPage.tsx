import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { createColumnHelper } from '@tanstack/react-table';
import { Copy, Eye, Pin, Plus, Trash2 } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Announcement } from '@/types';
import { announcementsApi } from '@/api/announcements';
import { usePermissions } from '@/hooks/use-permissions';
import { useTableQueryState } from '@/components/common/data-table/use-table-query-state';
import { DataTable } from '@/components/common/data-table/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { DateText } from '@/components/common/DateText';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { adminPath } from '@/lib/admin-path';
import { createAnnouncementShareText } from '@/lib/announcements';

const column = createColumnHelper<Announcement>();

export default function AnnouncementsAdminPage() {
  const { can, role } = usePermissions();
  const queryClient = useQueryClient();
  const { state, setState } = useTableQueryState({ filterIds: ['status', 'category', 'scopeLevel'] });
  const params = {
    page: state.page,
    pageSize: state.pageSize,
    q: state.q,
    status: state.filters.status as never,
    category: state.filters.category as never,
    scopeLevel: state.filters.scopeLevel as never,
  };
  const result = useQuery({ queryKey: ['announcements-admin', params], queryFn: () => announcementsApi.list(params) });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['announcements-admin'] });
  const pin = useMutation({ mutationFn: ({ id, pinned }: { id: string; pinned: boolean }) => announcementsApi.togglePin(id, pinned), onSuccess: refresh });
  const archive = useMutation({ mutationFn: (id: string) => announcementsApi.archive(id), onSuccess: refresh });
  const remove = useMutation({ mutationFn: (id: string) => announcementsApi.remove(id), onSuccess: refresh });

  const duplicate = (item: Announcement) => {
    const url = new URL(adminPath('/announcements/new'), window.location.origin);
    url.searchParams.set('duplicate', item.id);
    window.location.assign(`${url.pathname}${url.search}`);
  };
  const copyShareText = async (item: Announcement) => {
    const text = createAnnouncementShareText(item, `${window.location.origin}/announcements/${item.slug}`);
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Share text copied');
    } catch (error) {
      toast.error('Could not copy share text');
      console.error('Could not copy announcement share text.', error);
    }
  };

  const columns = useMemo(() => [
    column.accessor('titleAm', {
      header: 'Title',
      cell: ({ row }) => <div className="min-w-40"><p className="font-medium">{row.original.titleAm}</p>{row.original.titleEn && <p className="text-xs text-muted-foreground">{row.original.titleEn}</p>}</div>,
    }),
    column.accessor('category', { header: 'Category', cell: ({ getValue }) => <Badge variant="outline">{getValue()}</Badge> }),
    column.accessor('scopeLevel', { header: 'Scope', cell: ({ row }) => row.original.scopeLevel === 'region' ? 'Region' : row.original.scopeLevel === 'zone' ? row.original.zoneId : row.original.institutionId }),
    column.accessor('status', { header: 'Status', cell: ({ getValue }) => <Badge variant={getValue() === 'published' ? 'default' : 'secondary'}>{getValue()}</Badge> }),
    column.accessor('publishAt', { header: 'Publish date', cell: ({ getValue }) => <DateText value={getValue()} /> }),
    column.accessor('expiresAt', { header: 'Expiry', cell: ({ getValue }) => getValue() ? <DateText value={getValue()!} /> : '—' }),
    column.display({ id: 'flags', header: 'Flags', cell: ({ row }) => <span className="flex items-center gap-2">{row.original.pinned && <Pin aria-label="Pinned" className="h-4 w-4" />}{row.original.urgent && <span className="font-bold text-destructive">Urgent</span>}</span> }),
    column.accessor('createdBy', { header: 'Author', cell: ({ getValue }) => getValue() }),
    column.accessor('updatedAt', { header: 'Last updated', cell: ({ getValue }) => <DateText value={getValue()} /> }),
    column.display({
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => {
        const item = row.original;
        const canEdit = can('announcement.create') && (role !== 'MASJID_ADMIN' || item.createdBy);
        return <div className="flex flex-wrap gap-1">
          {canEdit && <Button asChild size="sm" variant="outline"><Link to={adminPath(`/announcements/${item.id}/edit`)}>Edit</Link></Button>}
          {canEdit && <Button size="icon-sm" variant="ghost" aria-label="Duplicate announcement" onClick={() => duplicate(item)}><Copy className="h-4 w-4" /></Button>}
          {can('announcement.publish') && <Button size="icon-sm" variant="ghost" aria-label={item.pinned ? 'Unpin announcement' : 'Pin announcement'} onClick={() => pin.mutate({ id: item.id, pinned: !item.pinned })}><Pin className="h-4 w-4" /></Button>}
          <Button size="icon-sm" variant="ghost" aria-label="Preview announcement" asChild><Link to={`/announcements/${item.slug}?preview=admin`}><Eye className="h-4 w-4" /></Link></Button>
          {can('announcement.publish') && item.status !== 'archived' && <Button size="sm" variant="outline" onClick={() => archive.mutate(item.id)}>Archive</Button>}
          {can('announcement.create') && <Button size="icon-sm" variant="ghost" aria-label="Delete announcement" onClick={() => { if (window.confirm(`Delete “${item.titleAm}”?`)) remove.mutate(item.id); }}><Trash2 className="h-4 w-4" /></Button>}
          <Button size="sm" variant="outline" onClick={() => void copyShareText(item)}>Copy share text</Button>
        </div>;
      },
    }),
  ], [archive, can, pin, remove, role]);

  return <div className="space-y-4">
    <PageHeader title="Announcements" description="Create, review and publish council announcements." actions={can('announcement.create') ? <Button asChild><Link to={adminPath('/announcements/new')}><Plus className="h-4 w-4" />New announcement</Link></Button> : undefined} />
    <DataTable
      columns={columns}
      data={result.data?.items ?? []}
      total={result.data?.total ?? 0}
      state={state}
      onStateChange={setState}
      isLoading={result.isLoading}
      isError={result.isError}
      onRetry={() => void result.refetch()}
      filters={[
        { id: 'status', label: 'Status', options: ['draft', 'pending_approval', 'scheduled', 'published', 'archived', 'rejected'].map((value) => ({ value, label: value })) },
        { id: 'category', label: 'Category', options: ['program', 'ramadan', 'eid', 'hajj', 'meeting', 'campaign', 'urgent', 'general'].map((value) => ({ value, label: value })) },
        { id: 'scopeLevel', label: 'Scope', options: ['region', 'zone', 'institution'].map((value) => ({ value, label: value })) },
      ]}
      searchPlaceholder="Search announcements"
      savedViewsKey="announcements"
      exportName="announcements"
      getRowId={(item) => item.id}
      mobileCard={(item) => <div className="space-y-2"><div className="flex items-start justify-between gap-2"><p className="font-semibold">{item.titleAm}</p><Badge>{item.status}</Badge></div><p className="text-xs text-muted-foreground">{item.category} · {item.scopeLevel} · {item.createdBy}</p><div className="flex flex-wrap gap-2"><Link className="text-primary underline" to={adminPath(`/announcements/${item.id}/edit`)}>Edit</Link><button className="text-primary underline" onClick={() => void copyShareText(item)}>Copy share text</button></div></div>}
    />
  </div>;
}
