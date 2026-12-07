import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TABLE_PAGE_SIZES } from './use-table-query-state';
import type { TableQueryState } from './types';

interface DataTablePaginationProps {
  state: TableQueryState;
  total: number;
  onStateChange: (
    patch: Partial<TableQueryState> & { filters?: Record<string, string> },
  ) => void;
}

function pageNumbers(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const values = new Set([1, total, current, current - 1, current + 1]);
  const pages = Array.from(values)
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);
  const result: (number | 'ellipsis')[] = [];
  pages.forEach((page, index) => {
    if (index > 0 && page - pages[index - 1] > 1) result.push('ellipsis');
    result.push(page);
  });
  return result;
}

export function DataTablePagination({ state, total, onStateChange }: DataTablePaginationProps) {
  const { t } = useTranslation();
  const pageCount = Math.max(1, Math.ceil(total / state.pageSize));
  const from = total === 0 ? 0 : (state.page - 1) * state.pageSize + 1;
  const to = Math.min(state.page * state.pageSize, total);

  return (
    <div className="flex flex-col gap-3 border-t px-1 pt-4 sm:flex-row sm:items-center">
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span>
          {t('table.showing', { from, to, total })}
        </span>
        <label className="flex items-center gap-1.5">
          <span>{t('table.rowsPerPage')}</span>
          <Select
            value={String(state.pageSize)}
            onValueChange={(value) => onStateChange({ pageSize: Number(value), page: 1 })}
          >
            <SelectTrigger className="h-7 w-[68px] text-xs" aria-label={t('table.rowsPerPage')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TABLE_PAGE_SIZES.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      </div>

      <div className="flex items-center gap-1 sm:ml-auto">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={() => onStateChange({ page: 1 })}
          disabled={state.page <= 1}
          aria-label={t('table.firstPage')}
        >
          <ChevronsLeft className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={() => onStateChange({ page: state.page - 1 })}
          disabled={state.page <= 1}
          aria-label={t('table.previousPage')}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="hidden items-center gap-1 xs:flex">
          {pageNumbers(state.page, pageCount).map((page, index) =>
            page === 'ellipsis' ? (
              <span key={`ellipsis-${index}`} className="px-1 text-xs text-muted-foreground">
                …
              </span>
            ) : (
              <Button
                key={page}
                type="button"
                variant={page === state.page ? 'default' : 'ghost'}
                size="icon-sm"
                onClick={() => onStateChange({ page })}
                aria-current={page === state.page ? 'page' : undefined}
                aria-label={t('table.pageOf', { page, pages: pageCount })}
                className="tabular-nums"
              >
                {page}
              </Button>
            ),
          )}
        </div>
        <span className="text-xs tabular-nums text-muted-foreground xs:hidden">
          {t('table.pageOf', { page: state.page, pages: pageCount })}
        </span>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={() => onStateChange({ page: state.page + 1 })}
          disabled={state.page >= pageCount}
          aria-label={t('table.nextPage')}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={() => onStateChange({ page: pageCount })}
          disabled={state.page >= pageCount}
          aria-label={t('table.lastPage')}
        >
          <ChevronsRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
