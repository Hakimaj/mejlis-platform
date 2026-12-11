import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Copy, Printer, Share2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@/shared/api/client';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { formatDate } from '@/lib/calendar';
import { useUiStore } from '@/stores/ui';
import { publicApi } from './api';
import { RichTextBody } from './RichTextBody';
import { SmartImage } from '@/components/common/SmartImage';

export default function AnnouncementDetailPage() {
  const { slug = '' } = useParams();
  const [search] = useSearchParams();
  const archived = search.get('archived') === 'true';
  const preview = search.get('preview') === 'admin';
  const [copied, setCopied] = useState(false);
  const language = useUiStore((state) => state.language);
  const calendar = useUiStore((state) => state.calendar);
  const announcement = useQuery({
    queryKey: ['public-announcement', slug, archived],
    queryFn: () => publicApi.announcement(slug, archived, preview),
  });
  const item = announcement.data;
  const publicUrl = typeof window === 'undefined' ? '' : window.location.href;
  const encoded = encodeURIComponent(publicUrl);
  const title = encodeURIComponent(item?.titleAm ?? '');

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
    } catch (error) {
      console.error('Could not copy announcement link.', error);
    }
  };

  if (announcement.isLoading) return <LoadingSkeleton variant="page" />;
  if (announcement.isError) {
    const expired = announcement.error instanceof ApiError && announcement.error.status === 410;
    return <div className="mx-auto max-w-2xl py-10"><ErrorState title={expired ? 'This announcement has expired' : 'Announcement not found'} description={expired ? 'This notice is no longer active. You can browse the archive or return to announcements.' : 'The announcement may have been removed or is not publicly available.'} /><Link to={`/announcements${archived ? '?archived=true' : ''}`} className="mt-4 inline-flex items-center gap-2 text-primary hover:underline"><ArrowLeft className="h-4 w-4" />Back to announcements</Link></div>;
  }
  if (!item) return null;

  return (
    <article className="mx-auto max-w-3xl">
      <Link to={`/announcements${archived ? '?archived=true' : ''}`} className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"><ArrowLeft className="h-4 w-4" />Back to list</Link>
      <SmartImage src={item.coverImage} kind="announcement" className="mt-5 max-h-[440px] w-full rounded-xl" aspectRatio="16 / 9" showCredit />
      {preview && <div role="status" className="mt-4 rounded-md border border-amber-500 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 print:hidden">Preview, not published</div>}
      <div className="mt-6 flex flex-wrap items-center gap-2"><span className="rounded-full bg-muted px-3 py-1 text-xs capitalize">{item.category}</span>{item.urgent && <span className="rounded-full bg-destructive/10 px-3 py-1 text-xs font-semibold text-destructive">Urgent</span>}{item.pinned && <span className="rounded-full bg-muted px-3 py-1 text-xs">Pinned</span>}</div>
      <h1 className="mt-3 text-3xl font-bold">{language === 'en' ? item.titleEn ?? item.titleAm : item.titleAm}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{formatDate(item.publishAt, calendar, language)} · {item.scopeLevel === 'region' ? 'Amhara Region' : item.scopeLevel === 'zone' ? item.zoneNameAm ?? 'Zone' : item.institutionNameAm ?? 'Masjid'}</p>
      <div className="mt-7 text-foreground"><RichTextBody value={language === 'en' && item.bodyEn ? item.bodyEn : item.bodyAm} /></div>
      {language === 'en' && !item.bodyEn && <p className="mt-2 text-xs text-muted-foreground">Available in Amharic only</p>}
      {item.attachments.length > 0 && <section className="mt-8"><h2 className="font-semibold">Attachments</h2><ul className="mt-2 list-inside list-disc">{item.attachments.map((file) => <li key={file.id}><a href={file.url} download={file.name} className="text-primary underline">{file.name}</a></li>)}</ul></section>}
      {item.linkedEvent && <section className="mt-8 rounded-xl border p-4"><h2 className="font-semibold">Related event</h2><p className="mt-2">{item.linkedEvent.titleAm}</p><p className="text-sm text-muted-foreground">{formatDate(item.linkedEvent.startDateTime, calendar, language)} · {item.linkedEvent.location}</p>{item.linkedEvent.lat && item.linkedEvent.lng && <a className="mt-2 inline-block text-sm text-primary underline" href={`https://www.google.com/maps?q=${item.linkedEvent.lat},${item.linkedEvent.lng}`} target="_blank" rel="noreferrer">Map</a>}</section>}
      {item.linkedCampaign && <Link to={`/campaigns/${item.linkedCampaign.slug ?? item.linkedCampaign.id}`} className="mt-8 block rounded-xl border p-4 hover:bg-muted/50"><h2 className="font-semibold">{item.linkedCampaign.titleAm}</h2><p className="mt-1 text-sm text-muted-foreground">ETB {item.linkedCampaign.raisedAmount.toLocaleString()} raised of ETB {item.linkedCampaign.goalAmount.toLocaleString()} · {item.linkedCampaign.fundType}</p></Link>}
      <div className="mt-8 flex flex-wrap gap-2 print:hidden">
        <button type="button" onClick={() => { if (navigator.share) void navigator.share({ title: item.titleAm, url: publicUrl }); else void copyLink(); }} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><Share2 className="h-4 w-4" />Share</button>
        <a href={`https://t.me/share/url?url=${encoded}&text=${title}`} target="_blank" rel="noreferrer" className="rounded-md border px-3 py-2 text-sm">Telegram</a>
        <a href={`https://wa.me/?text=${title}%20${encoded}`} target="_blank" rel="noreferrer" className="rounded-md border px-3 py-2 text-sm">WhatsApp</a>
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${encoded}`} target="_blank" rel="noreferrer" className="rounded-md border px-3 py-2 text-sm">Facebook</a>
        <button type="button" onClick={() => void copyLink()} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><Copy className="h-4 w-4" />{copied ? 'Copied' : 'Copy link'}</button>
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><Printer className="h-4 w-4" />Print</button>
      </div>
      <RelatedAnnouncements slug={slug} category={item.category} />
    </article>
  );
}

function RelatedAnnouncements({ slug, category }: { slug: string; category: string }) {
  const related = useQuery({ queryKey: ['public-announcements', 'related', category], queryFn: () => publicApi.announcements({ category: category as never, page: 1, pageSize: 4 }) });
  if (!related.data) return null;
  const items = related.data.items.filter((item) => item.slug !== slug).slice(0, 3);
  if (!items.length) return null;
  return <aside className="mt-10 border-t pt-5"><h2 className="text-lg font-semibold">Related announcements</h2><ul className="mt-3 space-y-2">{items.map((item) => <li key={item.id}><Link to={`/announcements/${item.slug}`} className="text-primary hover:underline">{item.titleAm}</Link></li>)}</ul></aside>;
}
