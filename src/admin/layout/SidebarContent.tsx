import { Link, NavLink } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BrandMark } from './BrandMark';
import { ScopeIndicator } from './ScopeIndicator';
import { NAV_GROUPS, isNavItemAllowed } from './nav';
import { adminPath } from '@/lib/admin-path';
import { useDashboardSummary } from '@/hooks/use-api-queries';
import { usePermissions } from '@/hooks/use-permissions';
import { useUiStore } from '@/stores/ui';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface SidebarContentProps {
  collapsed?: boolean;
  mobile?: boolean;
  onNavigate?: () => void;
}

const APP_VERSION = '1.0.0';

export function SidebarContent({ collapsed = false, mobile = false, onNavigate }: SidebarContentProps) {
  const { t } = useTranslation();
  const { can, canAny, isSuperAdmin } = usePermissions();
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);
  const zoneFilter = useUiStore((state) => state.zoneFilter);
  const { data: summary } = useDashboardSummary(isSuperAdmin ? zoneFilter : undefined);
  const pendingApprovals = summary?.pendingApprovals ?? 0;

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className={cn('flex items-center gap-3 px-4 pb-3 pt-5', collapsed && 'justify-center px-2')}>
        <Link
          to={adminPath()}
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <BrandMark />
          {!collapsed && (
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold tracking-tight">
                {t('app.shortName')}
              </span>
              <span className="block truncate text-[11px] text-sidebar-muted">{t('app.portal')}</span>
            </span>
          )}
        </Link>
      </div>

      <ScopeIndicator collapsed={collapsed} />

      <ScrollArea className="min-h-0 flex-1">
        <nav aria-label={t('nav.navigation')} className="space-y-5 px-2.5 pb-4">
          {NAV_GROUPS.map((group) => {
            const items = group.items.filter((item) => isNavItemAllowed(item, can, canAny));
            if (items.length === 0) return null;
            return (
              <div key={group.key} className="space-y-1">
                {!collapsed ? (
                  <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted">
                    {t(group.labelKey)}
                  </p>
                ) : (
                  <div className="mx-auto my-2 h-px w-8 bg-sidebar-border" aria-hidden="true" />
                )}
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const link = (
                      <NavLink
                        to={item.path}
                        end={item.path === adminPath()}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                          cn(
                            'group relative flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
                            collapsed && 'justify-center px-0',
                            isActive
                              ? 'bg-sidebar-accent text-white'
                              : 'text-sidebar-muted hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && (
                              <span
                                className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-accent"
                                aria-hidden="true"
                              />
                            )}
                            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            {!collapsed && <span className="truncate">{t(item.labelKey)}</span>}
                            {!collapsed && item.key === 'approvals' && pendingApprovals > 0 && (
                              <span className="ml-auto rounded-full bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold text-accent">
                                {pendingApprovals}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    );

                    return (
                      <li key={item.key}>
                        {collapsed ? (
                          <Tooltip>
                            <TooltipTrigger asChild>{link}</TooltipTrigger>
                            <TooltipContent side="right">{t(item.labelKey)}</TooltipContent>
                          </Tooltip>
                        ) : (
                          link
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>
      </ScrollArea>

      <div className={cn('border-t border-sidebar-border p-3', collapsed && 'px-2')}>
        {!collapsed && (
          <p className="mb-2 px-1 text-[10px] leading-relaxed text-sidebar-muted">
            {t('app.footer', { version: APP_VERSION })}
          </p>
        )}
        {!mobile && (
          <Button
            type="button"
            variant="ghost"
            size={collapsed ? 'icon-sm' : 'sm'}
            onClick={toggleSidebar}
            aria-label={collapsed ? t('nav.expand') : t('nav.collapse')}
            className={cn(
              'w-full justify-start gap-2 text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground',
              collapsed && 'justify-center',
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" />
                {t('nav.collapse')}
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
