import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { AppFooter } from './AppFooter';
import { SessionTimeoutDialog } from './SessionTimeoutDialog';
import { CommandPalette } from './CommandPalette';
import { KeyboardShortcutsDialog } from './KeyboardShortcutsDialog';
import { OnboardingTour } from './OnboardingTour';
import { useUiStore } from '@/stores/ui';
import { useSessionTimeout } from '@/hooks/use-session-timeout';
import { cn } from '@/lib/utils';
import { adminPath } from '@/lib/admin-path';

export function AppShell() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen);
  const [commandOpen, setCommandOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [offline, setOffline] = useState(() => !navigator.onLine);
  const { warningOpen, secondsLeft, staySignedIn } = useSessionTimeout(true);

  useEffect(() => {
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen((open) => !open);
        return;
      }
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (event.key === '?') {
        setShortcutsOpen(true);
      } else if (event.key === '/') {
        event.preventDefault();
        const search = document.querySelector<HTMLInputElement>('main input[type="search"], main input[placeholder]');
        search?.focus();
      } else if (event.key.toLowerCase() === 'n' && location.pathname.startsWith(adminPath('/registry/')) && !location.pathname.endsWith('/new')) {
        navigate(`${location.pathname}/new`);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [location.pathname, navigate]);

  return (
    <div className="min-h-dvh bg-background">
      <a
        href="#main-content"
        className="sr-only z-[100] rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        {t('app.skipToContent')}
      </a>

      <Sidebar />

      <div
        className={cn(
          'flex min-h-dvh flex-col transition-[padding] duration-200',
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-[272px]',
        )}
      >
        <Topbar onOpenCommand={() => setCommandOpen(true)} onOpenMobileNav={() => setMobileNavOpen(true)} />
        {offline && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 bg-warning px-4 py-1.5 text-xs font-medium text-warning-foreground"
          >
            <WifiOff className="h-3.5 w-3.5" />
            {t('app.offlineBanner')}
          </div>
        )}
        <main id="main-content" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
        <AppFooter />
      </div>

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
      <KeyboardShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      <OnboardingTour />
      <SessionTimeoutDialog open={warningOpen} secondsLeft={secondsLeft} onStay={staySignedIn} />
    </div>
  );
}
