import { useState } from 'react';
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type Row,
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table';
import { Download, Inbox, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { exportCsv, exportExcel, exportFileName, type ExportCell } from '@/lib/export';
import { DataTableToolbar } from './DataTableToolbar';
import { DataTablePagination } from './DataTablePagination';
import type { DataTableProps } from './types';

export function DataTable<TData>({
  columns,
  data,
  total,
  state,
  onStateChange,
  isLoading,
  isError,
  onRetry,
  filters,
  searchPlaceholder,
  savedViewsKey,
  exportName,
  mobileCard,
  emptyTitle,
  emptyDescription,
  toolbarActions,
  renderBulkActions,
  getRowId,
}: DataTableProps<TData>) {
  const { t } = useTranslation();
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const sorting: SortingState = state.sortBy
    ? [{ id: state.sortBy, desc: state.sortDir === 'desc' }]
    : [];

  const table = useReactTable({
    data,
    columns,
    state: { sorting, columnVisibility, rowSelection, globalFilter: state.q },
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    pageCount: Math.max(1, Math.ceil(total / state.pageSize)),
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    onSortingChange: (updater) => {
      const next = typeof updater === 'function' ? updater(sorting) : updater;
      const first = next[0];
      onStateChange({
        sortBy: first?.id ?? '',
        sortDir: first?.desc ? 'desc' : 'asc',
        page: 1,
      });
    },
    getCoreRowModel: getCoreRowModel(),
    getRowId: getRowId ? (row) => getRowId(row) : undefined,
  });

  const rows = table.getRowModel().rows;
  const selectedRows = table.getSelectedRowModel().rows;

  const exportRows = async (format: 'csv' | 'excel', selectedOnly = false) => {
    const source: Row<TData>[] = selectedOnly && selectedRows.length > 0 ? selectedRows : rows;
    const visibleColumns = table.getVisibleLeafColumns();
    const headers = visibleColumns.map(
      (column) => column.columnDef.meta?.label ?? String(column.id),
    );
    const values: ExportCell[][] = source.map((row) =>
      visibleColumns.map((column) => {
        const meta = column.columnDef.meta;
        if (meta?.exportValue) return meta.exportValue(row.original);
        const value = row.getValue(column.id);
        if (value === null || value === undefined) return '';
        if (typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean') {
          return value;
        }
        return String(value);
      }),
    );
    if (format === 'csv') {
      exportCsv(exportFileName(exportName, 'csv'), headers, values);
    } else {
      await exportExcel(exportFileName(exportName, 'xlsx'), headers, values, exportName);
    }
  };

  const clearFilters = () => {
    const nextFilters: Record<string, string> = {};
    (filters ?? []).forEach((filter) => {
      nextFilters[filter.id] = '';
    });
    onStateChange({ q: '', sortBy: '', page: 1, filters: nextFilters });
  };

  const hasSelection = selectedRows.length > 0;

  return (
    <div className="space-y-0">
      <DataTableToolbar
        table={table}
        state={state}
        onStateChange={onStateChange}
        filters={filters}
        searchPlaceholder={searchPlaceholder}
        savedViewsKey={savedViewsKey}
        onExport={(format) => void exportRows(format)}
        toolbarActions={toolbarActions}
      />

      {hasSelection && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-md border border-primary/20 bg-primary/5 px-3 py-2 text-sm">
          <span className="font-medium">
            {t('table.selectedCount', { count: selectedRows.length })}
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            {renderBulkActions?.(
              selectedRows.map((row) => row.original),
              () => setRowSelection({}),
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void exportRows('csv', true)}
            >
              <Download className="h-4 w-4" />
              {t('table.exportSelected')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setRowSelection({})}
            >
              <X className="h-4 w-4" />
              {t('table.clearSelection')}
            </Button>
          </div>
        </div>
      )}

      {isError ? (
        <ErrorState
          title={t('table.errorTitle')}
          description={t('table.errorDescription')}
          onRetry={onRetry}
        />
      ) : isLoading ? (
        <LoadingSkeleton variant="table" />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={emptyTitle ?? t('table.emptyTitle')}
          description={emptyDescription ?? t('table.emptyDescription')}
          action={
            <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
              {t('table.clearFilters')}
            </Button>
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-lg border bg-card md:block">
            <Table aria-label={t('table.total', { count: total })}>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id} className="hover:bg-transparent">
                    <TableHead className="w-10 pr-0">
                      <Checkbox
                        checked={
                          table.getIsAllPageRowsSelected()
                            ? true
                            : table.getIsSomePageRowsSelected()
                              ? 'indeterminate'
                              : false
                        }
                        onCheckedChange={(value) => table.toggleAllPageRowsSelected(Boolean(value))}
                        aria-label={t('table.selectAll')}
                      />
                    </TableHead>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id} style={{ width: header.getSize() }}>
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id} data-state={row.getIsSelected() ? 'selected' : undefined}>
                    <TableCell className="w-10 pr-0">
                      <Checkbox
                        checked={row.getIsSelected()}
                        onCheckedChange={(value) => row.toggleSelected(Boolean(value))}
                        aria-label={t('table.selectRow')}
                      />
                    </TableCell>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="space-y-3 md:hidden" aria-label={t('table.total', { count: total })}>
            {rows.map((row) => (
              <li
                key={row.id}
                className="rounded-lg border bg-card p-4 shadow-card data-[selected=true]:border-primary/40"
                data-selected={row.getIsSelected()}
              >
                <div className="flex items-start gap-3">
                  <Checkbox
                    checked={row.getIsSelected()}
                    onCheckedChange={(value) => row.toggleSelected(Boolean(value))}
                    aria-label={t('table.selectRow')}
                    className="mt-1"
                  />
                  <div className="min-w-0 flex-1">{mobileCard(row.original)}</div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {!isError && !isLoading && total > 0 && (
        <div className="pt-4">
          <DataTablePagination state={state} total={total} onStateChange={onStateChange} />
        </div>
      )}
    </div>
  );
}
