import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Event } from '@/types';
import { formatDate } from '@/lib/calendar';
import { useUiStore } from '@/stores/ui';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface EventCalendarViewProps {
  events: Event[];
}

export function EventCalendarView({ events }: EventCalendarViewProps) {
  const { t, i18n } = useTranslation();
  const calendar = useUiStore((s) => s.calendar);
  const locale = i18n.language === 'en' ? 'en' : 'am';

  const [mode, setMode] = useState<'month' | 'week'>('month');
  const [anchor, setAnchor] = useState(() => new Date());

  const days = useMemo(() => {
    if (mode === 'week') {
      const start = new Date(anchor);
      start.setDate(anchor.getDate() - anchor.getDay());
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        return d;
      });
    }
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const totalDays = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
    return Array.from({ length: totalDays }, (_, i) => {
      const d = new Date(first);
      d.setDate(i + 1);
      return d;
    });
  }, [anchor, mode]);

  const shift = (dir: -1 | 1) => {
    const next = new Date(anchor);
    if (mode === 'week') next.setDate(anchor.getDate() + dir * 7);
    else next.setMonth(anchor.getMonth() + dir);
    setAnchor(next);
  };

  return (
    <Card className="space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="icon-sm" onClick={() => shift(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold">
            {formatDate(anchor, calendar, locale, true)}
          </span>
          <Button type="button" variant="outline" size="icon-sm" onClick={() => shift(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <div className="inline-flex rounded-md border p-0.5">
          <Button
            type="button"
            size="sm"
            variant={mode === 'month' ? 'secondary' : 'ghost'}
            onClick={() => setMode('month')}
          >
            {t('events.calendar.month')}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mode === 'week' ? 'secondary' : 'ghost'}
            onClick={() => setMode('week')}
          >
            {t('events.calendar.week')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {days.map((day) => {
          const iso = day.toISOString().slice(0, 10);
          const dayEvents = events.filter((e) => e.startDateTime.slice(0, 10) === iso);
          return (
            <div key={iso} className="min-h-24 rounded-md border bg-background p-2 text-xs">
              <p className="mb-1 font-semibold text-muted-foreground">
                {formatDate(day, calendar, locale, false)}
              </p>
              <div className="space-y-1">
                {dayEvents.map((ev) => (
                  <Link
                    key={ev.id}
                    to={`/events/${ev.id}`}
                    className="block truncate rounded bg-primary/10 px-1.5 py-1 font-medium text-primary hover:bg-primary/20"
                  >
                    {ev.titleAm}
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {events.length > 0 && (
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">{t('events.totalCount', { count: events.length })}</Badge>
        </div>
      )}
    </Card>
  );
}
