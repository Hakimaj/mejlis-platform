import { useTranslation } from 'react-i18next';
import { formatDate, formatTime, formatWeekday } from '@/lib/calendar';
import { useUiStore } from '@/stores/ui';
import { cn } from '@/lib/utils';

interface DateTextProps {
  value: string | Date;
  withTime?: boolean;
  withWeekday?: boolean;
  className?: string;
}

export function DateText({ value, withTime = false, withWeekday = false, className }: DateTextProps) {
  const calendar = useUiStore((state) => state.calendar);
  const { i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en' : 'am';
  const date = typeof value === 'string' ? new Date(value) : value;
  const iso = date.toISOString();
  const formatted = formatDate(date, calendar, locale);

  return (
    <time dateTime={iso} className={cn('tabular-nums', className)}>
      {withWeekday ? `${formatWeekday(date, locale)} · ` : ''}
      {formatted}
      {withTime ? ` · ${formatTime(date, locale)}` : ''}
    </time>
  );
}
