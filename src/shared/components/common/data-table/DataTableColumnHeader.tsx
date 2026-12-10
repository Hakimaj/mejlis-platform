import type { Column } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface DataTableColumnHeaderProps<TData, TValue> {
  column: Column<TData, TValue>;
  title: string;
  className?: string;
}

export function DataTableColumnHeader<TData, TValue>({
  column,
  title,
  className,
}: DataTableColumnHeaderProps<TData, TValue>) {
  const { t } = useTranslation();
  if (!column.getCanSort()) {
    return <span className={className}>{title}</span>;
  }
  const sorted = column.getIsSorted();
  const Icon = sorted === 'asc' ? ArrowUp : sorted === 'desc' ? ArrowDown : ArrowUpDown;

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={cn('-ml-2 h-8 gap-1.5 px-2 text-xs font-semibold uppercase tracking-wide', className)}
      onClick={() => column.toggleSorting(sorted === 'asc')}
      aria-label={
        sorted === 'asc'
          ? t('table.sortDesc')
          : t('table.sortAsc')
      }
    >
      {title}
      <Icon className={cn('h-3.5 w-3.5', !sorted && 'opacity-40')} aria-hidden="true" />
    </Button>
  );
}
