import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { TableQueryState, TableSortDir } from './types';

export const TABLE_PAGE_SIZES = [10, 20, 50];

interface Options {
  filterIds?: string[];
  defaultPageSize?: number;
}

export function useTableQueryState({ filterIds = [], defaultPageSize = 10 }: Options = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const filterKey = filterIds.join('|');

  const state = useMemo<TableQueryState>(() => {
    const rawPage = Number(searchParams.get('page') ?? 1);
    const rawSize = Number(searchParams.get('size') ?? defaultPageSize);
    const filters: Record<string, string> = {};
    filterKey.split('|').forEach((id) => {
      if (id) filters[id] = searchParams.get(id) ?? '';
    });
    return {
      page: Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1,
      pageSize: TABLE_PAGE_SIZES.includes(rawSize) ? rawSize : defaultPageSize,
      q: searchParams.get('q') ?? '',
      sortBy: searchParams.get('sort') ?? '',
      sortDir: (searchParams.get('dir') === 'desc' ? 'desc' : 'asc') as TableSortDir,
      filters,
    };
  }, [searchParams, filterKey, defaultPageSize]);

  const setState = (
    patch: Partial<TableQueryState> & { filters?: Record<string, string> },
  ) => {
    const next = new URLSearchParams(searchParams);
    const size = patch.pageSize ?? state.pageSize;
    const filters = { ...state.filters, ...(patch.filters ?? {}) };

    if (size !== defaultPageSize) next.set('size', String(size));
    else next.delete('size');

    if (patch.q !== undefined) {
      if (patch.q) next.set('q', patch.q);
      else next.delete('q');
    }

    if (patch.sortBy !== undefined) {
      if (patch.sortBy) {
        next.set('sort', patch.sortBy);
        next.set('dir', patch.sortDir ?? 'asc');
      } else {
        next.delete('sort');
        next.delete('dir');
      }
    } else if (patch.sortDir !== undefined && state.sortBy) {
      next.set('sort', state.sortBy);
      next.set('dir', patch.sortDir);
    }

    filterKey.split('|').forEach((id) => {
      if (!id) return;
      const value = filters[id];
      if (value) next.set(id, value);
      else next.delete(id);
    });

    const resetPage =
      patch.page === undefined &&
      (patch.q !== undefined ||
        patch.filters !== undefined ||
        patch.sortBy !== undefined ||
        patch.pageSize !== undefined);
    const page = resetPage ? 1 : (patch.page ?? state.page);
    if (page > 1) next.set('page', String(page));
    else next.delete('page');

    setSearchParams(next, { replace: true });
  };

  const reset = () => {
    const next = new URLSearchParams();
    if (state.pageSize !== defaultPageSize) next.set('size', String(state.pageSize));
    setSearchParams(next, { replace: true });
  };

  return { state, setState, reset };
}
