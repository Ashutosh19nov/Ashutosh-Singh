import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownUp,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Search,
  XCircle,
} from 'lucide-react';

export const StatusLabel: React.FC<{ status: string }> = ({ status }) => {
  const s = status.toLowerCase();
  let tone = 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700';
  let Icon = Clock;

  if (
    s.includes('approved') ||
    s.includes('released') ||
    s.includes('delivered') ||
    s.includes('completed') ||
    s.includes('matched') ||
    s.includes('paid') ||
    s.includes('accepted') ||
    s.includes('active') ||
    s.includes('optimal') ||
    s.includes('resolved') ||
    s.includes('confirmed') ||
    s.includes('invoiced') ||
    s.includes('fully received')
  ) {
    tone = 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60';
    Icon = CheckCircle2;
  } else if (
    s.includes('rejected') ||
    s.includes('delayed') ||
    s.includes('cancelled') ||
    s.includes('mismatch') ||
    s.includes('stockout') ||
    s.includes('blocked') ||
    s.includes('overdue') ||
    s.includes('critical') ||
    s.includes('reversal')
  ) {
    tone = 'text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800/60';
    Icon = XCircle;
  } else if (
    s.includes('pending') ||
    s.includes('partial') ||
    s.includes('transit') ||
    s.includes('warning') ||
    s.includes('hold') ||
    s.includes('due') ||
    s.includes('in progress') ||
    s.includes('picking') ||
    s.includes('submitted') ||
    s.includes('open')
  ) {
    tone = 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/60';
    Icon = AlertTriangle;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium border rounded ${tone} whitespace-nowrap`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
};

export const KPITile: React.FC<{
  label: string;
  value: string | number;
  subtext?: string;
  trend?: string;
  tone?: 'default' | 'primary' | 'success' | 'warning' | 'danger';
  onClick?: () => void;
}> = ({ label, value, subtext, trend, tone = 'default', onClick }) => {
  const valueColor =
    tone === 'primary'
      ? 'text-[#0070F2] dark:text-sky-400'
      : tone === 'success'
        ? 'text-emerald-700 dark:text-emerald-400'
        : tone === 'warning'
          ? 'text-amber-700 dark:text-amber-400'
          : tone === 'danger'
            ? 'text-red-700 dark:text-red-400'
            : 'text-[#1D2D3E] dark:text-slate-100';

  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      onClick={onClick}
      className={`text-left bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 transition-colors ${
        onClick ? 'hover:border-[#0070F2] cursor-pointer' : ''
      }`}
    >
      <div className="text-xs font-medium text-[#556B82] dark:text-slate-400 truncate">{label}</div>
      <div className={`mt-1.5 text-2xl font-semibold font-display tabular-nums tracking-tight ${valueColor}`}>
        {value}
      </div>
      {(subtext || trend) && (
        <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-[#556B82] dark:text-slate-400">
          <span className="truncate">{subtext}</span>
          {trend && <span className="font-mono tabular-nums shrink-0">{trend}</span>}
        </div>
      )}
    </Comp>
  );
};

export interface ColumnDef<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
}

export function DataTable<T>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  searchFilter,
  pageSize = 10,
  toolbarExtra,
  emptyTitle = 'No matching records found',
  onRowClick,
}: {
  data: T[];
  columns: ColumnDef<T>[];
  searchPlaceholder?: string;
  searchFilter?: (row: T, query: string) => boolean;
  pageSize?: number;
  toolbarExtra?: React.ReactNode;
  emptyTitle?: string;
  onRowClick?: (row: T) => void;
}) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = q && searchFilter ? data.filter((r) => searchFilter(r, q)) : data;
    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      if (col?.sortValue) {
        const getVal = col.sortValue;
        list = [...list].sort((a, b) => {
          const va = getVal(a);
          const vb = getVal(b);
          if (va < vb) return sortDir === 'asc' ? -1 : 1;
          if (va > vb) return sortDir === 'asc' ? 1 : -1;
          return 0;
        });
      }
    }
    return list;
  }, [columns, data, query, searchFilter, sortDir, sortKey]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md overflow-hidden">
      <div className="px-4 py-3 border-b border-[#E5E9EE] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-[#556B82] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#F5F6F7] dark:bg-slate-950 border border-[#D9E0E6] dark:border-slate-700 rounded focus:outline-none focus:border-[#0070F2]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">{toolbarExtra}</div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F5F6F7] dark:bg-slate-950/60 border-b border-[#D9E0E6] dark:border-slate-800">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-3.5 py-2.5 text-xs font-semibold text-[#556B82] dark:text-slate-400 whitespace-nowrap ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  {col.sortValue ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-[#1D2D3E] dark:hover:text-slate-200"
                    >
                      <span>{col.header}</span>
                      <ArrowDownUp className="w-3 h-3 opacity-60" />
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E9EE] dark:divide-slate-800/80 text-sm">
            {paged.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-[#556B82] dark:text-slate-400">
                  {emptyTitle}
                </td>
              </tr>
            ) : (
              paged.map((row, idx) => (
                <tr
                  key={idx}
                  onClick={() => onRowClick?.(row)}
                  className={`hover:bg-[#F0F5FA] dark:hover:bg-slate-800/50 transition-colors ${
                    onRowClick ? 'cursor-pointer' : ''
                  }`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-3.5 py-2.5 align-middle ${
                        col.align === 'right' ? 'text-right tabular-nums' : 'text-left'
                      }`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="px-4 py-2.5 border-t border-[#E5E9EE] dark:border-slate-800 flex items-center justify-between text-xs text-[#556B82] dark:text-slate-400">
        <span className="tabular-nums">
          Showing {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} of {filtered.length} records
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="p-1.5 rounded border border-[#D9E0E6] dark:border-slate-700 disabled:opacity-40 hover:bg-[#F5F6F7] dark:hover:bg-slate-800"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="px-2 tabular-nums font-medium text-[#1D2D3E] dark:text-slate-200">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="p-1.5 rounded border border-[#D9E0E6] dark:border-slate-700 disabled:opacity-40 hover:bg-[#F5F6F7] dark:hover:bg-slate-800"
            aria-label="Next page"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export const SubTabBar: React.FC<{
  tabs: { id: string; label: string; tcode?: string }[];
  active: string;
  onChange: (id: string) => void;
}> = ({ tabs, active, onChange }) => (
  <div className="flex items-center gap-1 overflow-x-auto border-b border-[#D9E0E6] dark:border-slate-800 pb-0 mb-4">
    {tabs.map((tab) => {
      const isAct = tab.id === active;
      return (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`px-3.5 py-2 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
            isAct
              ? 'border-[#0070F2] text-[#0070F2] dark:text-sky-400'
              : 'border-transparent text-[#556B82] dark:text-slate-400 hover:text-[#1D2D3E] dark:hover:text-slate-200'
          }`}
        >
          <span>{tab.label}</span>
          {tab.tcode && <span className="ml-1.5 text-xs font-mono opacity-75">{tab.tcode}</span>}
        </button>
      );
    })}
  </div>
);
