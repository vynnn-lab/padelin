import { Plus, Search } from 'lucide-react';

interface CrudHeaderProps {
  title: string;
  searchQuery: string;
  searchPlaceholder: string;
  onSearchChange: (value: string) => void;
  onAdd: () => void;
  addLabel?: string;
}

export function CrudHeader({
  title,
  searchQuery,
  searchPlaceholder,
  onSearchChange,
  onAdd,
  addLabel = 'Tambah',
}: CrudHeaderProps) {
  return (
    <div className="mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <h1 className="text-xl font-bold tracking-tight text-slate-900">{title}</h1>

      <div className="flex items-center gap-2.5">
        <div className="relative flex-1 sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
          />
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 h-9 px-4 text-sm font-medium text-white bg-padel-700 rounded-md hover:bg-padel-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {addLabel}
        </button>
      </div>
    </div>
  );
}
