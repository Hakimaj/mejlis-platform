import { useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfWeek,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useTranslation } from 'react-i18next';

interface CalendarProps {
  selected?: Date;
  onSelect?: (date: Date) => void;
  className?: string;
  locale?: 'am' | 'en';
}

export function Calendar({ selected, onSelect, className, locale = 'am' }: CalendarProps) {
  const { t } = useTranslation();
  const [month, setMonth] = useState(() => selected ?? new Date());
  const intlLocale = locale === 'am' ? 'am-ET' : 'en-GB';
  const weekStart = startOfWeek(month, { weekStartsOn: 1 });
  const days = eachDayOfInterval({
    start: weekStart,
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  });
  const weekdays = eachDayOfInterval({
    start: weekStart,
    end: endOfWeek(weekStart, { weekStartsOn: 1 }),
  });

  return (
    <div className={cn('w-full select-none p-1', className)}>
      <div className="flex items-center justify-between gap-2 pb-3">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t('calendar.previousMonth')}
          onClick={() => setMonth((current) => addMonths(current, -1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="text-sm font-semibold" aria-live="polite">
          {new Intl.DateTimeFormat(intlLocale, { month: 'long', year: 'numeric' }).format(month)}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t('calendar.nextMonth')}
          onClick={() => setMonth((current) => addMonths(current, 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 pb-1 text-center text-xs font-medium text-muted-foreground">
        {weekdays.map((day) => (
          <span key={day.toISOString()} className="py-1">
            {new Intl.DateTimeFormat(intlLocale, { weekday: 'short' }).format(day)}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const isSelected = selected ? isSameDay(day, selected) : false;
          const outside = !isSameMonth(day, month);
          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => onSelect?.(day)}
              aria-label={format(day, 'PPP')}
              aria-selected={isSelected}
              className={cn(
                'flex h-9 items-center justify-center rounded-md text-sm transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                outside && 'text-muted-foreground/50',
                isSelected && 'bg-primary font-semibold text-primary-foreground hover:bg-primary',
              )}
            >
              {day.getDate()}
            </button>
          );
        })}
      </div>
      <div className="flex justify-center pt-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            const today = new Date();
            setMonth(today);
            onSelect?.(today);
          }}
        >
          {t('calendar.today')}
        </Button>
      </div>
    </div>
  );
}
