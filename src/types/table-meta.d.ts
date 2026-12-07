import '@tanstack/react-table';

declare module '@tanstack/react-table' {
  interface ColumnMeta<TData, TValue> {
    label?: string;
    exportValue?: (row: TData) => string | number | null | undefined;
    hideOnMobile?: boolean;
  }
}
