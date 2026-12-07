import { Building2, Globe2, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useInstitutions, useZones } from '@/hooks/use-api-queries';
import { usePermissions } from '@/hooks/use-permissions';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { cn } from '@/lib/utils';

function MasjidScopeName({ institutionId }: { institutionId?: string }) {
  const { data, isLoading } = useInstitutions({ type: 'masjid', pageSize: 10 });
  const { i18n } = useTranslation();
  if (isLoading) return <Skeleton className="h-3.5 w-28 bg-white/15" />;
  const institution = data?.items.find((item) => item.id === institutionId) ?? data?.items[0];
  return (
    <span className="truncate">
      {institution ? (i18n.language === 'en' && institution.nameEn ? institution.nameEn : institution.nameAm) : '—'}
    </span>
  );
}

interface ScopeIndicatorProps {
  collapsed?: boolean;
}

export function ScopeIndicator({ collapsed = false }: ScopeIndicatorProps) {
  const { t, i18n } = useTranslation();
  const { role, isSuperAdmin } = usePermissions();
  const user = useAuthStore((state) => state.user);
  const { data: zones } = useZones();
  const zoneFilter = useUiStore((state) => state.zoneFilter);
  const setZoneFilter = useUiStore((state) => state.setZoneFilter);

  const zone = zones?.find((item) => item.id === user?.zoneId);
  const locale = i18n.language === 'en' ? 'en' : 'am';

  let icon = Globe2;
  let scopeKey = 'scope.region';
  let content = <span className="truncate">{t('scope.regionValue')}</span>;

  if (role === 'ZONE_ADMIN') {
    icon = MapPin;
    scopeKey = 'scope.zone';
    content = (
      <span className="truncate">
        {zone ? (locale === 'en' ? zone.nameEn : zone.nameAm) : t('common.loading')}
      </span>
    );
  } else if (role === 'MASJID_ADMIN') {
    icon = Building2;
    scopeKey = 'scope.masjid';
    content = <MasjidScopeName institutionId={user?.institutionId} />;
  }

  const Icon = icon;

  if (collapsed) {
    return (
      <div className="flex justify-center px-2 pb-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex h-9 w-9 items-center justify-center rounded-md border border-sidebar-border bg-sidebar-accent/60 text-sidebar-foreground">
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">{t(scopeKey)}</span>
            </div>
          </TooltipTrigger>
          <TooltipContent side="right">
            <div className="space-y-0.5">
              <p className="font-medium">{t(scopeKey)}</p>
              <div className="text-background/80">{content}</div>
            </div>
          </TooltipContent>
        </Tooltip>
      </div>
    );
  }

  return (
    <div className="mx-3 mb-3 space-y-2">
      <div className="rounded-md border border-sidebar-border bg-sidebar-accent/50 px-3 py-2">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted">
          <Icon className="h-3 w-3" aria-hidden="true" />
          {t(scopeKey)}
        </div>
        <div className="mt-0.5 text-xs font-medium text-sidebar-foreground">{content}</div>
      </div>
      {isSuperAdmin && (
        <div>
          <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-sidebar-muted">
            {t('scope.filterZone')}
          </label>
          <Select
            value={zoneFilter ?? 'all'}
            onValueChange={(value) => setZoneFilter(value === 'all' ? null : value)}
          >
            <SelectTrigger
              className={cn(
                'h-8 border-sidebar-border bg-sidebar-accent/50 text-xs text-sidebar-foreground shadow-none focus:ring-sidebar-ring',
              )}
              aria-label={t('scope.filterZone')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('scope.allZones')}</SelectItem>
              {zones?.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {locale === 'en' ? item.nameEn : item.nameAm}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}
