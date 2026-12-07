import type { ColumnDef } from '@tanstack/react-table';
import type { ReactNode } from 'react';

export type TableSortDir = 'asc' | 'desc';

export interface TableQueryState {
  page: number;
  pageSize: number;
  q: string;
  sortBy: string;
  sortDir: TableSortDir;
  filters: Record<string, string>;
}

export interface DataTableFilterOption {
  value: string;
  label: string;
}

export interface DataTableFilter {
  id: string;
  label: string;
  options: DataTableFilterOption[];
}

export interface DataTableProps<TData> {
  columns: ColumnDef<TData, unknown>[];
  data: TData[];
  total: number;
  state: TableQueryState;
  onStateChange: (
    patch: Partial<TableQueryState> & { filters?: Record<string, string> },
  ) => void;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  filters?: DataTableFilter[];
  searchPlaceholder?: string;
  savedViewsKey: string;
  exportName: string;
  mobileCard: (row: TData) => ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  toolbarActions?: ReactNode;
  renderBulkActions?: (selectedRows: TData[], clearSelection: () => void) => ReactNode;
  getRowId?: (row: TData) => string;
}
