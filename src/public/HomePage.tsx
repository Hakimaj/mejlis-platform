import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Heart, Megaphone, Users } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { SmartImage } from '@/components/common/SmartImage';
import { formatDate } from '@/lib/calendar';
import { isRamadanBannerVisible } from '@/lib/announcements';
import { useUiStore } from '@/stores/ui';
import { publicApi } from './api';

const QUICK_ACTIONS = [
  { href: '/give', label: 'Donate', icon: Heart },
  { href: '/membership', label: 'Pay membership fee', icon: Users },
  { href: '/directory/masjids', label: 'Find a nearby masjid', icon: Building2 },
  { href: '/announcements', label: 'Announcements', icon: Megaphone },
];

export default function HomePage() {
  const { i18n } = useTranslation();
  const language = i18n.language === 'en' ? 'en' : 'am';
  const calendar = useUiStore((state) => state.calendar);
  const [ramadanOverride, setRamadanOverride] = useState<'auto' | 'on' | 'off'>('auto');
  const now = new Date();
  const featured = useQuery({ queryKey: ['public-featured-campaigns'], queryFn: publicApi.featuredCampaigns });
  const announcements = useQuery({ queryKey: ['public-announcements', 'home'], queryFn: () => publicApi.announcements({ page: 1, pageSize: 3, sort: 'newest' }) });
  const stats = useQuery({ queryKey: ['public-stats'], queryFn: publicApi.stats });
  const featuredItems = featured.data?.items ?? [];
  const announcementItems = announcements.data?.items ?? [];
  const ramadan = isRamadanBannerVisible(now, ramadanOverride);

  return (
    <div className="space-y-12">
      <section className="rounded-2xl bg-primary px-6 py-10 text-primary-foreground sm:px-10">
        <p className="text-sm font-semibold">የአማራ ክልል እስልምና ጉዳዮች ምክር ቤት</p>
        <h1 className="mt-3 max-w-3xl text-3xl font-bold leading-tight sm:text-5xl">እንኳን ወደ አማራ ክልል እስልምና ጉዳዮች ምክር ቤት በደህና መጡ</h1>
        <p className="mt-4 text-sm opacity-90">{formatDate(now, calendar, language)} · {formatDate(now, 'hijri', language)}</p>
        <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {QUICK_ACTIONS.map(({ href, label, icon: Icon }) => <Link key={href} to={href} className="flex min-h-20 items-center gap-3 rounded-xl bg-white/10 p-4 font-semibold transition hover:bg-white/20"><Icon className="h-6 w-6 shrink-0" /><span>{label}</span><ArrowRight className="ml-auto h-4 w-4" /></Link>)}
        </div>
      </section>

      {import.meta.env.DEV && <div className="flex items-center gap-2 text-xs text-muted-foreground"><span>Dev Ramadan banner:</span>{(['auto', 'on', 'off'] as const).map((value) => <button key={value} type="button" className={`rounded border px-2 py-1 ${ramadanOverride === value ? 'bg-muted font-semibold' : ''}`} onClick={() => setRamadanOverride(value)}>{value}</button>)}</div>}
      {ramadan && <section className="rounded-xl border border-emerald-300 bg-emerald-50 p-5 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-50"><h2 className="text-xl font-bold">የረመዳን አባልነት ክፍያ</h2><p className="mt-1">ማህበረሰባችንን ለመደገፍ የዓመቱን የአባልነት ክፍያ ይክፈሉ።</p><Link to="/membership" className="mt-3 inline-flex items-center gap-2 font-semibold underline">Pay membership fee <ArrowRight className="h-4 w-4" /></Link></section>}

      <section>
        <div className="mb-4 flex items-end justify-between"><div><p className="text-sm font-semibold uppercase tracking-wide text-primary">Take part</p><h2 className="text-2xl font-bold">Featured campaigns</h2></div><Link to="/campaigns" className="text-sm font-semibold text-primary hover:underline">All campaigns</Link></div>
        {featured.isLoading ? <LoadingSkeleton variant="cards" /> : featured.isError ? <ErrorState title="Campaigns are unavailable" onRetry={() => void featured.refetch()} /> : featuredItems.length === 0 ? <EmptyState title="No featured campaigns yet" /> : <div className="grid gap-4 md:grid-cols-3">{featuredItems.map((campaign) => { const progress = campaign.goalAmount ? Math.min(campaign.raisedAmount / campaign.goalAmount * 100, 100) : 0; const days = Math.max(0, Math.ceil((new Date(campaign.endDate).getTime() - now.getTime()) / 86_400_000)); return <Link key={campaign.id} to={`/campaigns/${campaign.slug}`} className="overflow-hidden rounded-xl border bg-card transition hover:shadow-md"><SmartImage src={campaign.coverImage} kind="campaign" className="h-40 w-full" aspectRatio="16 / 9" /><div className="space-y-3 p-4"><div className="flex justify-between gap-2"><h3 className="font-semibold">{language === 'en' ? campaign.titleEn ?? campaign.titleAm : campaign.titleAm}</h3><span className="h-fit rounded-full bg-muted px-2 py-1 text-xs">{campaign.fundType}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${progress}%` }} /></div><div className="flex justify-between text-xs text-muted-foreground"><span>ETB {campaign.raisedAmount.toLocaleString()} raised</span><span>{days} days left</span></div><p className="text-sm">Goal ETB {campaign.goalAmount.toLocaleString()}</p></div></Link> })}</div>}
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between"><div><p className="text-sm font-semibold uppercase tracking-wide text-primary">Stay informed</p><h2 className="text-2xl font-bold">Latest announcements</h2></div><Link to="/announcements" className="text-sm font-semibold text-primary hover:underline">View all</Link></div>
        {announcements.isLoading ? <LoadingSkeleton variant="cards" /> : announcements.isError ? <ErrorState title="Announcements are unavailable" onRetry={() => void announcements.refetch()} /> : announcementItems.length === 0 ? <EmptyState title="No announcements yet" /> : <div className="grid gap-3 md:grid-cols-3">{announcementItems.map((item) => <Link key={item.id} to={`/announcements/${item.slug}`} className="rounded-xl border bg-card p-4 hover:shadow-sm"><span className="text-xs font-semibold uppercase text-primary">{item.category}</span><h3 className="mt-2 font-semibold">{language === 'en' ? item.titleEn ?? item.titleAm : item.titleAm}</h3><p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{language === 'en' && item.bodyEn ? item.bodyEn : item.bodyAm}</p>{language === 'en' && !item.bodyEn && <span className="text-xs text-muted-foreground">Available in Amharic only</span>}<p className="mt-3 text-xs text-muted-foreground">{formatDate(item.publishAt, calendar, language)}</p></Link>)}</div>}
      </section>

      <section>
        <div className="mb-4"><p className="text-sm font-semibold uppercase tracking-wide text-primary">Our reach</p><h2 className="text-2xl font-bold">Community impact</h2></div>
        {stats.isLoading ? <LoadingSkeleton variant="cards" /> : stats.isError ? <ErrorState title="Impact statistics are unavailable" onRetry={() => void stats.refetch()} /> : stats.data ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[['Registered masjids', stats.data.registeredMasjids], ['Madrasas', stats.data.registeredMadrasas], ['Zones covered', stats.data.zonesCovered], ['Raised this year', `ETB ${stats.data.totalRaisedThisYear.toLocaleString()}`]].map(([label, value]) => <div key={label} className="rounded-xl border bg-card p-5"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-bold">{value}</p></div>)}</div> : null}
      </section>

      <section className="rounded-xl bg-muted/50 p-6 sm:p-8"><h2 className="text-2xl font-bold">How your giving is used</h2><p className="mt-3 max-w-3xl text-muted-foreground">Your contributions support masjid services, learning, community care and transparent local projects. Donations are recorded and allocated to approved initiatives.</p><Link to="/transparency" className="mt-4 inline-flex items-center gap-2 font-semibold text-primary hover:underline">Transparency reports <ArrowRight className="h-4 w-4" /></Link></section>
    </div>
  );
}
