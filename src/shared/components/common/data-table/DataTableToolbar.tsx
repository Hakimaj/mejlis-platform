import { useEffect, useRef } from 'react';
import type { Table } from '@tanstack/react-table';
import {
  Check,
  Columns3,
  Download,
  Filter,
  Rows3,
  Search,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useUiStore } from '@/stores/ui';
import { cn } from '@/lib/utils';
import type { DataTableFilter, TableQueryState } from './types';
import { SavedViews } from './SavedViews';

interface DataTableToolbarProps<TData> {
  table: Table<TData>;
  state: TableQueryState;
  onStateChange: (patch: Partial<TableQueryState> & { filters?: Record<string, string> }) => void;
  filters?: DataTableFilter[];
  searchPlaceholder?: string;
  savedViewsKey: string;
  onExport: (format: 'csv' | 'excel') => void;
  toolbarActions?: React.ReactNode;
}

export function DataTableToolbar<TData>({
  table,
  state,
  onStateChange,
  filters = [],
  searchPlaceholder,
  savedViewsKey,
  onExport,
  toolbarActions,
}: DataTableToolbarProps<TData>) {
  const { t } = useTranslation();
  const density = useUiStore((ui) => ui.density);
  const setDensity = useUiStore((ui) => ui.setDensity);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (inputRef.current && inputRef.current.value !== state.q) {
      inputRef.current.value = state.q;
    }
  }, [state.q]);

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    [],
  );

  const queueSearch = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => onStateChange({ q: value, page: 1 }), 350);
  };

  const clearSearch = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (inputRef.current) inputRef.current.value = '';
    onStateChange({ q: '', page: 1 });
  };

  const hiddenCount = table.getAllLeafColumns().filter((column) => !column.getIsVisible()).length;

  return (
    <div className="flex flex-col gap-3 pb-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={inputRef}
            defaultValue={state.q}
            onChange={(event) => queueSearch(event.target.value)}
            placeholder={searchPlaceholder ?? t('table.searchPlaceholder')}
            aria-label={t('common.search')}
            className="h-9 pl-8 pr-8"
          />
          {state.q && (
            <button
              type="button"
              onClick={clearSearch}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={t('common.clear')}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {filters.map((filter) => {
          const value = state.filters[filter.id] ?? '';
          const active = filter.options.find((option) => option.value === value);
          return (
            <Popover key={filter.id}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={cn('h-9 gap-1.5', active && 'border-primary/40 bg-primary/5')}
                >
                  <Filter className="h-3.5 w-3.5" />
                  <span>{filter.label}</span>
                  {active && (
                    <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                      {active.label}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-56 p-1.5">
                <p className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                  {t('table.filterBy', { label: filter.label })}
                </p>
                <ul>
                  <li>
                    <button
                      type="button"
                      onClick={() => onStateChange({ filters: { [filter.id]: '' }, page: 1 })}
                      className="flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {t('table.all')}
                      {!value && <Check className="h-3.5 w-3.5 text-primary" />}
                    </button>
                  </li>
                  {filter.options.map((option) => (
                    <li key={option.value}>
                      <button
                        type="button"
                        onClick={() =>
                          onStateChange({ filters: { [filter.id]: option.value }, page: 1 })
                        }
                        className="flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="truncate">{option.label}</span>
                        {value === option.value && <Check className="h-3.5 w-3.5 text-primary" />}
                      </button>
                    </li>
                  ))}
                </ul>
              </PopoverContent>
            </Popover>
          );
        })}

        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {toolbarActions}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="h-9 gap-1.5">
                <Columns3 className="h-4 w-4" />
                <span className="hidden xl:inline">{t('table.columns')}</span>
                {hiddenCount > 0 && (
                  <span className="rounded-full bg-muted px-1.5 text-[10px]">{hiddenCount}</span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>{t('table.toggleColumns')}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {table
                .getAllLeafColumns()
                .filter((column) => column.getCanHide())
                .map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    checked={column.getIsVisible()}
                    onCheckedChange={(checked) => column.toggleVisibility(checked)}
                    onSelect={(event) => event.preventDefault()}
                  >
                    {column.columnDef.meta?.label ?? column.id}
                  </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="h-9 gap-1.5">
                <Rows3 className="h-4 w-4" />
                <span className="hidden xl:inline">{t('table.density')}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup value={density} onValueChange={(value) => setDensity(value as typeof density)}>
                <DropdownMenuRadioItem value="comfortable">
                  {t('table.comfortable')}
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="compact">{t('table.compact')}</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="h-9 gap-1.5">
                <Download className="h-4 w-4" />
                <span className="hidden xl:inline">{t('table.export')}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => onExport('csv')}>{t('table.exportCsv')}</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onExport('excel')}>{t('table.exportExcel')}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <SavedViews storageKey={savedViewsKey} />
        </div>
      </div>
    </div>
  );
}
