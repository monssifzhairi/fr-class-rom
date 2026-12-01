import { type ReactNode, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';

interface DataTableColumn<T> {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (value: unknown, row: T) => ReactNode;
  className?: string;
  headerClassName?: string;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  loading?: boolean;
  emptyTitle?: string;
  emptyText?: string;
  className?: string;
  onRowClick?: (row: T) => void;
  selectable?: boolean;
  onSelectionChange?: (selected: Set<string>) => void;
  getRowId?: (row: T) => string;
}

/**
 * DataTable — consistent, accessible data table.
 * Supports sorting, selection, loading, empty states.
 * Hairline borders, no excessive padding, tabular-nums for numeric data.
 */
export function DataTable<T>({
  columns,
  data,
  loading = false,
  emptyTitle,
  emptyText,
  className,
  onRowClick,
  selectable = false,
  onSelectionChange,
  getRowId = (row: unknown) => String(row),
}: DataTableProps<T>) {
  const { t } = useLanguage();
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortDesc, setSortDesc] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const sortedData = useMemo(() => {
    if (!sortBy) return data;
    return [...data].sort((a, b) => {
      const aVal = (a as unknown as Record<string, unknown>)[sortBy] as string | number;
      const bVal = (b as unknown as Record<string, unknown>)[sortBy] as string | number;
      let cmp = 0;
      if (aVal < bVal) cmp = -1;
      else if (aVal > bVal) cmp = 1;
      return sortDesc ? -cmp : cmp;
    });
  }, [data, sortBy, sortDesc]);

  const toggleSelectAll = () => {
    if (selected.size === sortedData.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(sortedData.map((r) => getRowId(r))));
    }
    onSelectionChange?.(selected.size === sortedData.length ? new Set() : new Set(sortedData.map((r) => getRowId(r))));
  };

  const toggleRow = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    onSelectionChange?.(selected);
  };

  if (loading) {
    return (
      <div className={cn('rounded-xl border border-border/60 bg-secondary/40', className)}>
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
          <svg className="h-5 w-5 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          {t('loading')}
        </div>
      </div>
    );
  }

  if (sortedData.length === 0) {
    return (
      <div className={cn('flex flex-col items-center justify-center gap-2.5 px-8 py-16 text-center', className)}>
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent-foreground">
          <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <h3 className="font-display text-lg font-semibold text-foreground tracking-tight">{emptyTitle ?? t('noResults')}</h3>
        <p className="max-w-sm text-sm text-muted-foreground">{emptyText ?? t('emptyStateText')}</p>
      </div>
    );
  }

  return (
    <div className={cn('rounded-xl border border-border/60', className)}>
      {selectable && (
        <div className="flex items-center gap-2 border-b border-border/60 bg-secondary/40 px-3 py-2">
          <input
            type="checkbox"
            checked={selected.size === sortedData.length && sortedData.length > 0}
            onChange={toggleSelectAll}
            className="h-3.5 w-3.5 accent-primary"
            aria-label={t('selectAll')}
          />
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            {selected.size > 0 ? `${selected.size} ${t('selected')}` : ''}
          </span>
        </div>
      )}
      <table className="w-full text-[11px]">
        <thead>
          <tr className="border-b border-border/60">
            {selectable && <th className="px-3 py-2.5 w-8" />}
            {columns.map((col) => (
              <th
                key={col.key}
                className={cn(
                  'px-3 py-2.5 text-start font-semibold uppercase tracking-wider text-muted-foreground',
                  col.sortable && 'cursor-pointer hover:text-primary transition-colors',
                  col.headerClassName,
                )}
                onClick={() => col.sortable && (sortBy === col.key ? setSortDesc(!sortDesc) : setSortBy(col.key))}
              >
                {col.label}
                {col.sortable && sortBy === col.key && (
                  <span className={cn('ms-1 h-3.5 w-3.5', sortDesc ? 'text-primary' : 'text-muted-foreground')}>
                    {sortDesc ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  </span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {sortedData.map((row) => {
            const rowId = getRowId(row);
            const isSelected = selected.has(rowId);
            return (
              <tr
                key={rowId}
                className={cn(
                  'transition-colors hover:bg-accent/50',
                  isSelected && 'bg-primary/5',
                  onRowClick ? 'cursor-pointer' : '',
                )}
                onClick={() => onRowClick?.(row)}
              >
                {selectable && (
                  <td className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleRow(rowId)}
                      className="h-3.5 w-3.5 accent-primary"
                      aria-label={String(rowId)}
                    />
                  </td>
                )}
                {columns.map((col) => {
                  const value = (row as unknown as Record<string, unknown>)[col.key];
                  return (
                    <td
                      key={col.key}
                      className={cn('px-3 py-2.5 align-middle', col.className)}
                    >
                      {col.render ? col.render(value, row) : (
                        <span
                          className={cn(
                            typeof value === 'number' ? 'tabular-nums' : '',
                            'text-foreground',
                          )}
                          dir="auto"
                        >
                          {value != null ? String(value) : '—'}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}