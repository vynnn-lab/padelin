import { ReactNode } from 'react';
import { Pagination } from '../ui/Pagination';

export interface ReportFilterActions {
  onApply: () => void;
  onReset: () => void;
}

interface ReportLayoutProps {
  title: string;
  description: string;
  filters: ReactNode;
  onApply: () => void;
  onReset: () => void;
  aboveTable?: ReactNode;
  chart?: ReactNode;
  totalRows: number;
  pageSize?: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  isEmpty: boolean;
  table: ReactNode;
  summaryNote?: string;
}

export function ReportLayout({
  title,
  description,
  filters,
  onApply,
  onReset,
  aboveTable,
  chart,
  totalRows,
  pageSize = 10,
  currentPage,
  onPageChange,
  isEmpty,
  table,
  summaryNote,
}: ReportLayoutProps) {
  const safeSummary =
    summaryNote ??
    (totalRows === 0
      ? 'Total 0 baris hasil laporan'
      : `Menampilkan ${Math.min(totalRows, (currentPage - 1) * pageSize + 1)}–${Math.min(
          totalRows,
          currentPage * pageSize
        )} dari ${totalRows} baris`);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap items-end gap-3">
          {filters}
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onReset}
              className="h-9 px-3.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={onApply}
              className="h-9 px-4 text-sm font-medium text-white bg-padel-700 rounded-md hover:bg-padel-800 transition-colors whitespace-nowrap"
            >
              Terapkan
            </button>
          </div>
        </div>
      </div>

      {isEmpty ? (
        <div className="bg-white border border-slate-200 rounded-lg px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-700">Tidak ada data untuk filter ini</p>
        </div>
      ) : (
        <>
          {aboveTable}

          {chart && (
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              {chart}
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">{table}</div>
            <Pagination
              totalItems={totalRows}
              pageSize={pageSize}
              currentPage={currentPage}
              onPageChange={onPageChange}
              summaryText={safeSummary}
            />
          </div>
        </>
      )}
    </div>
  );
}

export const FILTER_LABEL_CLASS = 'block text-xs font-medium text-slate-600 mb-1';
export const FILTER_INPUT_CLASS =
  'h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15';
