import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { CalendarDays, Languages, Moon, Sun, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminPath } from '@/lib/admin-path';
import { formatDate } from '@/lib/calendar';
import { publicApi } from './api';
import { useUiStore } from '@/stores/ui';

const links = [
  ['/', 'Home'],
  ['/announcements', 'Announcements'],
  ['/give', 'Give'],
  ['/membership', 'Membership'],
  ['/directory/masjids', 'Masjids'],
  ['/about', 'About'],
];

export function PublicLayout() {
  const { i18n } = useTranslation();
  const { data } = useQuery({
    queryKey: ['public-announcements', 'urgent'],
    queryFn: () => publicApi.announcements({ page: 1, pageSize: 50 }),
  });
  const [dismissed, setDismissed] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('public-dismissed-announcements') ?? '[]') as string[];
    } catch {
      return [];
    }
  });
  const settings = useQuery({ queryKey: ['public-settings'], queryFn: () => publicApi.publicSettings() });
  const calendar = useUiStore((state) => state.calendar);
  const setCalendar = useUiStore((state) => state.setCalendar);
  const theme = useUiStore((state) => state.theme);
  const toggleTheme = useUiStore((state) => state.toggleTheme);
  const language = useUiStore((state) => state.language);
  const setLanguage = useUiStore((state) => state.setLanguage);
  const urgent = data?.items.find((item) => item.urgent && item.pinned && !dismissed.includes(item.id));
  const social = [
    ['Telegram', import.meta.env.VITE_SOCIAL_TELEGRAM],
    ['Facebook', import.meta.env.VITE_SOCIAL_FACEBOOK],
    ['YouTube', import.meta.env.VITE_SOCIAL_YOUTUBE],
  ].filter((item): item is [string, string] => Boolean(item[1]));
  const date = new Date();
  const dismiss = (id: string) => {
    const next = [...dismissed, id];
    setDismissed(next);
    localStorage.setItem('public-dismissed-announcements', JSON.stringify(next));
  };

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 py-4">
          <Link to="/" className="flex min-w-0 items-center gap-3 font-bold">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-lg text-primary-foreground">م</span>
            <span className="leading-tight">
              <span className="block text-base">የአማራ ክልል እስልምና ጉዳዮች ምክር ቤት</span>
              <span className="block text-xs font-medium text-muted-foreground">Amhara Region Islamic Affairs Council</span>
            </span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <label className="sr-only" htmlFor="public-calendar">Calendar</label>
            <select id="public-calendar" value={calendar} onChange={(event) => setCalendar(event.target.value as typeof calendar)} className="h-9 rounded-md border bg-background px-2 text-sm">
              <option value="ethiopian">Ethiopian</option>
              <option value="hijri">Hijri</option>
              <option value="gregorian">Gregorian</option>
            </select>
            <button type="button" aria-label="Toggle language" onClick={() => { const next = language === 'am' ? 'en' : 'am'; setLanguage(next); void i18n.changeLanguage(next); }} className="rounded-md border p-2"><Languages className="h-4 w-4" /></button>
            <button type="button" aria-label="Toggle theme" onClick={toggleTheme} className="rounded-md border p-2">{theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</button>
          </div>
        </div>
        <nav className="mx-auto hidden max-w-7xl gap-1 overflow-x-auto px-4 pb-3 md:flex" aria-label="Main navigation">
          {links.map(([href, label]) => <NavLink key={href} to={href} end={href === '/'} className={({ isActive }) => `whitespace-nowrap rounded-md px-3 py-2 text-sm ${isActive ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}>{label}</NavLink>)}
        </nav>
      </header>
      {urgent && (
        <div className="bg-destructive px-4 py-2 text-destructive-foreground">
          <div className="mx-auto flex max-w-7xl items-center gap-3 text-sm">
            <Link to={`/announcements/${urgent.slug}`} className="min-w-0 flex-1 truncate font-semibold">{urgent.titleAm} · {urgent.titleEn}</Link>
            <button type="button" aria-label="Dismiss urgent announcement" onClick={() => dismiss(urgent.id)}><X className="h-4 w-4" /></button>
          </div>
        </div>
      )}
      <main className="mx-auto min-h-[65vh] max-w-7xl px-4 py-8 pb-24 md:pb-10">
        {settings.data?.maintenanceMode ? <div className="mx-auto max-w-lg rounded-xl border p-8 text-center"><h1 className="text-2xl font-bold">{i18n.t('maintenance.title')}</h1><p className="mt-3 text-muted-foreground">{i18n.t('maintenance.description')}</p></div> : <Outlet />}
      </main>
      <footer className="border-t bg-card">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:grid-cols-2 lg:grid-cols-4">
          <section><h2 className="font-semibold">Contact</h2><p className="mt-2 text-sm text-muted-foreground">Bahir Dar, Amhara Region, Ethiopia</p><p className="text-sm text-muted-foreground">+251 58 220 1234</p><a className="text-sm text-primary hover:underline" href="mailto:info@amhara-islamic.org">info@amhara-islamic.org</a></section>
          <section><h2 className="font-semibold">Follow the council</h2><div className="mt-2 flex flex-wrap gap-3 text-sm">{social.length ? social.map(([name, href]) => <a key={name} href={href} target="_blank" rel="noreferrer" className="text-primary hover:underline">{name}</a>) : <span className="text-muted-foreground">Social links coming soon</span>}</div></section>
          <section><h2 className="font-semibold">Information</h2><div className="mt-2 flex gap-3 text-sm"><Link to="/privacy" className="text-primary hover:underline">Privacy</Link><Link to="/terms" className="text-primary hover:underline">Terms</Link><Link to="/contact" className="text-primary hover:underline">Contact</Link></div></section>
          <section><h2 className="flex items-center gap-2 font-semibold"><CalendarDays className="h-4 w-4" />Today</h2><p className="mt-2 text-sm text-muted-foreground">{formatDate(date, 'ethiopian', language)}</p><p className="text-sm text-muted-foreground">{formatDate(date, 'hijri', language)}</p><Link to={adminPath('/login')} className="mt-2 inline-block text-xs text-muted-foreground hover:text-primary">Staff login</Link></section>
        </div>
      </footer>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-card p-1 md:hidden" aria-label="Mobile navigation">
        {links.filter(([href]) => ['/', '/announcements', '/give', '/membership', '/directory/masjids'].includes(href)).map(([href, label]) => <NavLink key={href} to={href} end={href === '/'} className={({ isActive }) => `truncate rounded px-1 py-2 text-center text-[11px] ${isActive ? 'font-semibold text-primary' : 'text-muted-foreground'}`}>{label}</NavLink>)}
      </nav>
    </div>
  );
}

export default PublicLayout;
