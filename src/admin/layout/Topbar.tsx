import { Link, useMatches } from 'react-router-dom';
import { Home, Languages, Menu, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { useUiStore } from '@/stores/ui';
import { NotificationsMenu } from './NotificationsMenu';
import { UserMenu } from './UserMenu';
import { adminPath } from '@/lib/admin-path';

interface RouteHandle {
  titleKey?: string;
  groupKey?: string;
}

interface TopbarProps {
  onOpenCommand: () => void;
  onOpenMobileNav: () => void;
}

export function Topbar({ onOpenCommand, onOpenMobileNav }: TopbarProps) {
  const { t } = useTranslation();
  const matches = useMatches() as Array<{ handle?: RouteHandle }>;
  const language = useUiStore((state) => state.language);
  const setLanguage = useUiStore((state) => state.setLanguage);

  const current = [...matches].reverse().find((match) => match.handle?.titleKey);
  const groupKey = current?.handle?.groupKey;
  const titleKey = current?.handle?.titleKey;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:px-6 lg:px-8">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="lg:hidden"
        onClick={onOpenMobileNav}
        aria-label={t('nav.openMenu')}
      >
        <Menu className="h-5 w-5" />
      </Button>

      <Breadcrumb className="min-w-0 flex-1">
        <BreadcrumbList className="flex-nowrap">
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to={adminPath()} aria-label={t('nav.items.dashboard')}>
                <Home className="h-4 w-4" />
              </Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          {groupKey && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem className="hidden sm:inline-flex">
                <span>{t(groupKey)}</span>
              </BreadcrumbItem>
            </>
          )}
          {titleKey && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbPage className="truncate">{t(titleKey)}</BreadcrumbPage>
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <Button
          type="button"
          variant="outline"
          onClick={onOpenCommand}
          className="h-9 w-9 justify-center gap-2 px-0 text-muted-foreground sm:w-auto sm:justify-start sm:px-3"
          aria-keyshortcuts="Control+K Meta+K"
          aria-label={t('command.title')}
        >
          <Search className="h-4 w-4" />
          <span className="hidden text-xs md:inline">{t('topbar.search')}</span>
          <kbd className="ml-2 hidden rounded border bg-muted px-1.5 py-0.5 font-sans text-[10px] font-medium text-muted-foreground lg:inline">
            {t('topbar.searchShortcut')}
          </kbd>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setLanguage(language === 'am' ? 'en' : 'am')}
          aria-label={t('topbar.language')}
          className="gap-1.5 px-2"
        >
          <Languages className="h-4 w-4" />
          <span className="text-xs font-semibold">{language === 'am' ? 'አማ' : 'EN'}</span>
        </Button>

        <NotificationsMenu />
        <UserMenu />
      </div>
    </header>
  );
}
