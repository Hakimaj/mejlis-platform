import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pin } from 'lucide-react';
import { SmartImage } from '@/components/common/SmartImage';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { formatDate } from '@/lib/calendar';
import { useUiStore } from '@/stores/ui';
import { publicApi } from './api';

const categories = ['all', 'program', 'ramadan', 'eid', 'hajj', 'meeting', 'campaign', 'urgent', 'general'];

export default function AnnouncementsPage() {
  const { i18n } = useTranslation();
  const language = i18n.language === 'en' ? 'en' : 'am';
  const calendar = useUiStore((state) => state.calendar);
  const [category, setCategory] = useState('all');
  const [zoneId, setZoneId] = useState(() => localStorage.getItem('public-my-zone') ?? '');
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [archived, setArchived] = useState(false);
  const [page, setPage] = useState(1);
  const result = useQuery({
    queryKey: ['public-announcements', { category, zoneId, submittedQuery, archived, page }],
    queryFn: () =>
      publicApi.announcements({
        category: category === 'all' ? undefined : category as never,
        zoneId: zoneId || undefined,
        q: submittedQuery || undefined,
        archived,
        page,
        pageSize: 9,
      }),
  });
  const items = result.data?.items ?? [];
  const changeZone = (value: string) => {
    setZoneId(value);
    if (value) localStorage.setItem('public-my-zone', value);
    else localStorage.removeItem('public-my-zone');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-primary">Council updates</p><h1 className="mt-1 text-3xl font-bold">{archived ? 'Announcement archive' : 'Announcements'}</h1></header>
      <div className="flex flex-wrap gap-2" aria-label="Announcement categories">{categories.map((value) => <button key={value} type="button" onClick={() => { setCategory(value); setPage(1); }} className={`rounded-full border px-3 py-1.5 text-sm ${category === value ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted'}`}>{value === 'all' ? 'All' : value}</button>)}</div>
      <form className="grid gap-2 sm:grid-cols-[1fr_220px_auto]" onSubmit={(event) => { event.preventDefault(); setSubmittedQuery(query.trim()); setPage(1); }}>
        <input aria-label="Search announcements" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search announcements" className="h-10 rounded-md border bg-background px-3" />
        <select aria-label="My zone" value={zoneId} onChange={(event) => changeZone(event.target.value)} className="h-10 rounded-md border bg-background px-3">
          <option value="">All zones</option>
          <option value="z-bahirdar">Bahir Dar</option><option value="z-north-gondar">North Gondar</option><option value="z-south-gondar">South Gondar</option><option value="z-north-wollo">North Wollo</option><option value="z-south-wollo">South Wollo</option><option value="z-north-shewa">North Shewa</option><option value="z-east-gojjam">East Gojjam</option><option value="z-west-gojjam">West Gojjam</option><option value="z-awi">Awi</option><option value="z-wag-hemra">Wag Hemra</option>
        </select>
        <button type="submit" className="h-10 rounded-md bg-primary px-4 font-semibold text-primary-foreground">Search</button>
      </form>
      <label className="flex w-fit items-center gap-2 text-sm"><input type="checkbox" checked={archived} onChange={(event) => { setArchived(event.target.checked); setPage(1); }} />Include archive</label>

      {result.isLoading ? <LoadingSkeleton variant="cards" /> : result.isError ? <ErrorState title="Announcements could not be loaded" onRetry={() => void result.refetch()} /> : items.length === 0 ? <EmptyState title="No announcements found" description="Try another search or category." /> : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => <Link key={item.id} to={`/announcements/${item.slug}${archived ? '?archived=true' : ''}`} className={`overflow-hidden rounded-xl border bg-card transition hover:shadow-md ${item.urgent ? 'border-destructive' : ''}`}>
            <SmartImage src={item.coverImage} kind="announcement" className="h-40 w-full" aspectRatio="16 / 9" />
            <div className="space-y-2 p-4">
              <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-muted px-2 py-1 text-xs capitalize">{item.category}</span>{item.pinned && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Pin className="h-3 w-3" />Pinned</span>}{item.urgent && <span className="text-xs font-bold text-destructive">Urgent</span>}</div>
              <h2 className="text-lg font-semibold">{language === 'en' ? item.titleEn ?? item.titleAm : item.titleAm}</h2>
              <p className="line-clamp-3 text-sm text-muted-foreground">{language === 'en' && item.bodyEn ? item.bodyEn : item.bodyAm}</p>
              {language === 'en' && !item.bodyEn && <span className="text-xs text-muted-foreground">Available in Amharic only</span>}
              <div className="flex flex-wrap gap-x-3 text-xs text-muted-foreground"><span>{formatDate(item.publishAt, calendar, language)}</span><span>{item.scopeLevel === 'region' ? 'Region' : item.scopeLevel === 'zone' ? item.zoneNameAm ?? 'Zone' : item.institutionNameAm ?? 'Masjid'}</span></div>
            </div>
          </Link>)}
        </div>
      )}
      {result.data && result.data.total > 9 && <div className="flex items-center justify-center gap-3"><button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded-md border px-3 py-2 disabled:opacity-40">Previous</button><span className="text-sm">Page {page} of {Math.ceil(result.data.total / 9)}</span><button type="button" disabled={page >= Math.ceil(result.data.total / 9)} onClick={() => setPage((value) => value + 1)} className="rounded-md border px-3 py-2 disabled:opacity-40">Load more</button></div>}
    </div>
  );
}
