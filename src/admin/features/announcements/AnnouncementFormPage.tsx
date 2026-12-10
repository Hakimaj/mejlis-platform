import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Announcement, AnnouncementCategory, AnnouncementScopeLevel } from '@/types';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { announcementsApi } from '@/api/announcements';
import { institutionsApi } from '@/api/institutions';
import { useZones } from '@/hooks/use-api-queries';
import { usePermissions } from '@/hooks/use-permissions';
import { adminPath } from '@/lib/admin-path';
import { SimpleRichEditor } from '@/features/campaigns/SimpleRichEditor';

const categories: AnnouncementCategory[] = ['program', 'ramadan', 'eid', 'hajj', 'meeting', 'campaign', 'urgent', 'general'];
const draftKey = (id?: string) => `announcement-draft:${id ?? 'new'}`;
const localDateTimeValue = (value: string) => {
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};
const emptyAnnouncement = (): Partial<Announcement> => ({
  slug: '',
  titleAm: '',
  titleEn: '',
  bodyAm: '',
  bodyEn: '',
  category: 'general',
  scopeLevel: 'region',
  attachments: [],
  publishAt: new Date().toISOString(),
  pinned: false,
  urgent: false,
  status: 'draft',
});

export default function AnnouncementFormPage() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const duplicateId = search.get('duplicate');
  const existingQuery = useQuery({ queryKey: ['announcement-admin', id], queryFn: () => announcementsApi.detail(id!), enabled: Boolean(id) });
  const duplicateQuery = useQuery({ queryKey: ['announcement-admin', duplicateId], queryFn: () => announcementsApi.detail(duplicateId!), enabled: Boolean(duplicateId) });
  const { data: existing } = existingQuery;
  const { data: duplicate } = duplicateQuery;
  const initial = useMemo(() => {
    if (existing) return existing;
    if (duplicate) return { ...duplicate, id: undefined, slug: `${duplicate.slug}-copy`, status: 'draft' as const, createdBy: undefined, approvedBy: undefined, createdAt: undefined, updatedAt: undefined };
    return emptyAnnouncement();
  }, [existing, duplicate]);

  if ((id && existingQuery.isError) || (duplicateId && duplicateQuery.isError)) {
    return <ErrorState title="Announcement could not be loaded" description="Return to the announcements list and try again." />;
  }
  if ((id && !existing) || (duplicateId && !duplicate)) {
    return <LoadingSkeleton variant="form" />;
  }

  return <AnnouncementFormEditor id={id} duplicateId={duplicateId ?? undefined} initial={initial} />;
}

function AnnouncementFormEditor({
  id,
  duplicateId,
  initial,
}: {
  id?: string;
  duplicateId?: string;
  initial: Partial<Announcement>;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: zones = [] } = useZones();
  const { data: institutions } = useQuery({
    queryKey: ['announcement-institutions'],
    queryFn: () => institutionsApi.list({ type: 'masjid', pageSize: 100 }),
  });
  const { role, zoneId, institutionId } = usePermissions();
  const canPublish = role === 'SUPER_ADMIN' || role === 'ZONE_ADMIN';
  const [form, setForm] = useState<Partial<Announcement>>(() => {
    let value = initial;
    try {
      const restored = localStorage.getItem(draftKey(id));
      if (restored && !id && !duplicateId) {
        value = { ...emptyAnnouncement(), ...JSON.parse(restored) as Partial<Announcement> };
      }
    } catch (error) {
      console.error('Could not restore the announcement draft.', error);
    }
    return {
      ...value,
      scopeLevel: role === 'MASJID_ADMIN' ? 'institution' : role === 'ZONE_ADMIN' ? 'zone' : value.scopeLevel ?? 'region',
      zoneId: role === 'MASJID_ADMIN' || role === 'ZONE_ADMIN' ? zoneId : value.zoneId,
      institutionId: role === 'MASJID_ADMIN' ? institutionId : value.institutionId,
    };
  });
  const [dirty, setDirty] = useState(false);
  const [attachmentName, setAttachmentName] = useState('');
  const [campaignId, setCampaignId] = useState('');
  const [eventId, setEventId] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    if (dirty) localStorage.setItem(draftKey(id), JSON.stringify(form));
  }, [dirty, form, id]);
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty]);

  const save = useMutation({
    mutationFn: async (status: 'draft' | 'submit' | 'publish') => {
      if (!form.titleAm?.trim() || !form.bodyAm?.trim()) throw new Error('Amharic title and body are required.');
      const input = {
        slug: form.slug?.trim() || form.titleAm.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        titleAm: form.titleAm.trim(),
        titleEn: form.titleEn?.trim() ?? '',
        bodyAm: form.bodyAm,
        bodyEn: form.bodyEn ?? '',
        category: form.category ?? 'general',
        scopeLevel: form.scopeLevel ?? 'region',
        zoneId: form.scopeLevel === 'region' ? undefined : role === 'ZONE_ADMIN' ? zoneId : form.zoneId,
        institutionId: form.scopeLevel === 'institution' ? role === 'MASJID_ADMIN' ? institutionId : form.institutionId : undefined,
        coverImage: form.coverImage ?? '',
        attachments: form.attachments ?? [],
        publishAt: form.publishAt ?? new Date().toISOString(),
        expiresAt: form.expiresAt ?? '',
        pinned: Boolean(form.pinned),
        urgent: Boolean(form.urgent),
        linkedEventId: eventId || form.linkedEventId || '',
        linkedCampaignId: campaignId || form.linkedCampaignId || '',
        status: 'draft' as const,
      };
      const saved = id ? await announcementsApi.update(id, input) : await announcementsApi.create(input);
      if (status === 'submit') {
        if (role === 'MASJID_ADMIN') return announcementsApi.submit(saved.id);
        if (canPublish) return announcementsApi.publish(saved.id);
      }
      if (status === 'publish' && canPublish) return announcementsApi.publish(saved.id);
      return saved;
    },
    onSuccess: (item) => {
      setDirty(false);
      localStorage.removeItem(draftKey(id));
      void queryClient.invalidateQueries({ queryKey: ['announcements-admin'] });
      void queryClient.invalidateQueries({ queryKey: ['approvals'] });
      toast.success(item.status === 'pending_approval' ? 'Submitted for approval' : item.status === 'published' || item.status === 'scheduled' ? 'Announcement published or scheduled' : 'Draft saved');
      navigate(adminPath('/announcements'));
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'Announcement could not be saved'),
  });

  const update = (patch: Partial<Announcement>) => {
    setDirty(true);
    setForm((value) => ({ ...value, ...patch }));
  };
  const addAttachment = () => {
    const name = attachmentName.trim();
    if (!name) return;
    update({ attachments: [...(form.attachments ?? []), { id: `att-${Date.now()}`, name, url: `/mock/announcements/${encodeURIComponent(name)}`, mediaType: name.toLowerCase().endsWith('.pdf') ? 'pdf' : 'image' }] });
    setAttachmentName('');
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    save.mutate('draft');
  };
  const openPreview = async () => {
    const saved = id ? await announcementsApi.update(id, form) : await announcementsApi.create({
      ...(emptyAnnouncement() as Omit<Announcement, 'id' | 'createdBy' | 'approvedBy' | 'createdAt' | 'updatedAt'>),
      ...(form as Omit<Announcement, 'id' | 'createdBy' | 'approvedBy' | 'createdAt' | 'updatedAt'>),
      slug: form.slug || `preview-${Date.now()}`,
      titleAm: form.titleAm ?? '',
      bodyAm: form.bodyAm ?? '',
    });
    setDirty(false);
    setPreviewUrl(`/announcements/${saved.slug}?preview=admin`);
    window.open(`/announcements/${saved.slug}?preview=admin`, '_blank', 'noopener,noreferrer');
  };
  const title = id ? 'Edit announcement' : duplicateId ? 'Duplicate announcement' : 'Create announcement';
  const zonesInScope = zones.filter((zone) => role !== 'ZONE_ADMIN' || zone.id === zoneId);
  const institutionsInScope = (institutions?.items ?? []).filter((institution) => role !== 'ZONE_ADMIN' || institution.zoneId === zoneId);
  const currentScope = form.scopeLevel as AnnouncementScopeLevel | undefined;

  return <form onSubmit={submit} className="mx-auto max-w-4xl space-y-6">
    <header className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm text-muted-foreground">Communication</p><h1 className="text-2xl font-bold">{title}</h1></div><button type="button" className="rounded-md border px-3 py-2 text-sm" onClick={() => { if (!dirty || window.confirm('Discard unsaved changes?')) navigate(adminPath('/announcements')); }}>Cancel</button></header>
    <section className="space-y-4 rounded-xl border bg-card p-5"><h2 className="text-lg font-semibold">Content</h2>
      <label className="block text-sm">Amharic title<input required value={form.titleAm ?? ''} onChange={(event) => update({ titleAm: event.target.value })} className="mt-1 h-10 w-full rounded-md border bg-background px-3" /></label>
      <label className="block text-sm">English title<input value={form.titleEn ?? ''} onChange={(event) => update({ titleEn: event.target.value })} className="mt-1 h-10 w-full rounded-md border bg-background px-3" /></label>
      <div className="space-y-1.5 text-sm"><label htmlFor="announcement-body-am">Amharic body</label><SimpleRichEditor value={form.bodyAm ?? ''} onChange={(bodyAm) => update({ bodyAm })} rows={7} /></div>
      <div className="space-y-1.5 text-sm"><label htmlFor="announcement-body-en">English body</label><SimpleRichEditor value={form.bodyEn ?? ''} onChange={(bodyEn) => update({ bodyEn })} rows={5} /></div>
      <label className="block text-sm">Category<select value={form.category ?? 'general'} onChange={(event) => update({ category: event.target.value as AnnouncementCategory })} className="mt-1 h-10 rounded-md border bg-background px-3">{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
      <label className="block text-sm">Cover image URL<input value={form.coverImage ?? ''} onChange={(event) => update({ coverImage: event.target.value })} className="mt-1 h-10 w-full rounded-md border bg-background px-3" /></label>
      <div className="flex flex-wrap gap-2"><input aria-label="Attachment file name" value={attachmentName} onChange={(event) => setAttachmentName(event.target.value)} placeholder="Attachment name (PDF/image)" className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3" /><button type="button" className="rounded-md border px-3" onClick={addAttachment}>Add attachment</button></div>
      <ul className="space-y-1 text-sm">{(form.attachments ?? []).map((attachment) => <li key={attachment.id} className="flex items-center justify-between">{attachment.name}<button type="button" onClick={() => update({ attachments: (form.attachments ?? []).filter((item) => item.id !== attachment.id) })} className="text-destructive">Remove</button></li>)}</ul>
    </section>
    <section className="space-y-4 rounded-xl border bg-card p-5"><h2 className="text-lg font-semibold">Audience</h2>
      <label className="block text-sm">Scope<select value={form.scopeLevel ?? 'region'} onChange={(event) => update({ scopeLevel: event.target.value as AnnouncementScopeLevel, zoneId: role === 'ZONE_ADMIN' ? zoneId : undefined, institutionId: role === 'MASJID_ADMIN' ? institutionId : undefined })} disabled={role === 'MASJID_ADMIN'} className="mt-1 h-10 w-full rounded-md border bg-background px-3">{(role === 'SUPER_ADMIN' ? ['region', 'zone', 'institution'] : role === 'ZONE_ADMIN' ? ['zone', 'institution'] : ['institution']).map((scope) => <option key={scope} value={scope}>{scope}</option>)}</select></label>
      {currentScope !== 'region' && <label className="block text-sm">Zone<select required value={role === 'ZONE_ADMIN' ? zoneId ?? '' : form.zoneId ?? ''} disabled={role === 'ZONE_ADMIN' || role === 'MASJID_ADMIN'} onChange={(event) => update({ zoneId: event.target.value, institutionId: undefined })} className="mt-1 h-10 w-full rounded-md border bg-background px-3"><option value="">Select a zone</option>{zonesInScope.map((zone) => <option key={zone.id} value={zone.id}>{zone.nameAm}</option>)}</select></label>}
      {currentScope === 'institution' && <label className="block text-sm">Institution<select required value={role === 'MASJID_ADMIN' ? institutionId ?? '' : form.institutionId ?? ''} disabled={role === 'MASJID_ADMIN'} onChange={(event) => update({ institutionId: event.target.value })} className="mt-1 h-10 w-full rounded-md border bg-background px-3"><option value="">Select a masjid</option>{institutionsInScope.map((institution) => <option key={institution.id} value={institution.id}>{institution.nameAm}</option>)}</select></label>}
    </section>
    <section className="space-y-4 rounded-xl border bg-card p-5"><h2 className="text-lg font-semibold">Schedule</h2>
      <label className="block text-sm">Publish date and time<input type="datetime-local" value={form.publishAt ? localDateTimeValue(form.publishAt) : ''} onChange={(event) => update({ publishAt: event.target.value ? new Date(event.target.value).toISOString() : undefined })} className="mt-1 h-10 rounded-md border bg-background px-3" /></label>
      <label className="block text-sm">Optional expiry<input type="datetime-local" value={form.expiresAt ? localDateTimeValue(form.expiresAt) : ''} onChange={(event) => update({ expiresAt: event.target.value ? new Date(event.target.value).toISOString() : '' })} className="mt-1 h-10 rounded-md border bg-background px-3" /></label>
    </section>
    <section className="space-y-4 rounded-xl border bg-card p-5"><h2 className="text-lg font-semibold">Options</h2>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(form.pinned)} onChange={(event) => update({ pinned: event.target.checked })} />Pin announcement</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(form.urgent)} onChange={(event) => update({ urgent: event.target.checked, pinned: event.target.checked || Boolean(form.pinned) })} />Show urgent banner</label>
      <label className="block text-sm">Linked event ID<input value={eventId || form.linkedEventId || ''} onChange={(event) => { setEventId(event.target.value); update({ linkedEventId: event.target.value || undefined }); }} className="mt-1 h-10 w-full rounded-md border bg-background px-3" /></label>
      <label className="block text-sm">Linked campaign ID<input value={campaignId || form.linkedCampaignId || ''} onChange={(event) => { setCampaignId(event.target.value); update({ linkedCampaignId: event.target.value || undefined }); }} className="mt-1 h-10 w-full rounded-md border bg-background px-3" /></label>
    </section>
    <section className="rounded-xl border bg-card p-5"><h2 className="text-lg font-semibold">Review</h2><p className="mt-2 text-sm text-muted-foreground">Check both language versions, audience scope, publish time, and attachments before publishing.</p><ul className="mt-3 list-inside list-disc text-sm"><li>{form.titleAm?.trim() ? 'Amharic title added' : 'Amharic title required'}</li><li>{form.bodyAm?.trim() ? 'Amharic body added' : 'Amharic body required'}</li><li>Audience: {form.scopeLevel ?? 'region'}</li></ul></section>
    <div className="flex flex-wrap justify-end gap-2"><button type="button" onClick={() => void openPreview()} className="rounded-md border px-4 py-2 text-sm">Preview as public</button>{previewUrl && <a target="_blank" rel="noreferrer" href={previewUrl} className="self-center text-sm text-primary underline">Open preview</a>}<button disabled={save.isPending} type="submit" className="rounded-md border px-4 py-2 text-sm">Save as draft</button><button disabled={save.isPending} type="button" onClick={() => save.mutate('submit')} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">{role === 'MASJID_ADMIN' ? 'Submit for approval' : 'Submit'}</button>{canPublish && <button disabled={save.isPending} type="button" onClick={() => save.mutate('publish')} className="rounded-md border px-4 py-2 text-sm">Publish / Schedule</button>}</div>
  </form>;
}
