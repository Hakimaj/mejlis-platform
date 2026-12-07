import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Bell, CheckCircle2, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DateText } from '@/components/common/DateText';
import { EmptyState } from '@/components/common/EmptyState';
import { useNotifications } from '@/hooks/use-api-queries';
import { cn } from '@/lib/utils';

const TONE_ICON = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
};

export function NotificationsMenu() {
  const { t } = useTranslation();
  const { data, isLoading } = useNotifications();
  const [readIds, setReadIds] = useState<string[]>([]);
  const [open, setOpen] = useState(false);

  const items = data?.items ?? [];
  const unread = items.filter((item) => !item.read && !readIds.includes(item.id)).length;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={
            unread > 0 ? `${t('notifications.title')} (${t('notifications.unread', { count: unread })})` : t('notifications.title')
          }
        >
          <Bell className="h-4.5 w-4.5" />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground">
              {unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(360px,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <h2 className="text-sm font-semibold">{t('notifications.title')}</h2>
          {unread > 0 && (
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto p-0 text-xs"
              onClick={() => setReadIds(items.map((item) => item.id))}
            >
              {t('notifications.markAllRead')}
            </Button>
          )}
        </div>
        <ScrollArea className="max-h-[360px]">
          {isLoading && (
            <div className="space-y-3 p-4">
              {[0, 1, 2].map((index) => (
                <div key={index} className="h-12 animate-pulse rounded-md bg-muted" />
              ))}
            </div>
          )}
          {!isLoading && items.length === 0 && (
            <EmptyState compact icon={Bell} title={t('notifications.empty')} className="m-3 border-0" />
          )}
          <ul className="divide-y">
            {items.map((item) => {
              const Icon = TONE_ICON[item.tone];
              const isRead = item.read || readIds.includes(item.id);
              return (
                <li key={item.id}>
                  <Link
                    to={item.href}
                    onClick={() => {
                      setReadIds((ids) => [...ids, item.id]);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex gap-3 px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                      isRead && 'opacity-60',
                    )}
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                        item.tone === 'warning'
                          ? 'bg-warning/10 text-warning'
                          : item.tone === 'success'
                            ? 'bg-success/10 text-success'
                            : 'bg-info/10 text-info',
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 space-y-1">
                      <span className="block text-sm leading-snug">
                        {t(item.messageKey, item.params ?? {})}
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        <DateText value={item.createdAt} withTime />
                      </span>
                    </span>
                    {!isRead && (
                      <span className="ml-auto mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
