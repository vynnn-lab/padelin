import {
  LayoutDashboard,
  CalendarCheck,
  MapPin,
  Users,
  Tag,
  Package,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PageId } from '../types';

export const CRUD_NAV_ITEMS: Array<{ id: PageId; label: string; icon: typeof MapPin }> = [
  { id: 'booking', label: 'Booking', icon: CalendarCheck },
  { id: 'lapangan', label: 'Lapangan', icon: MapPin },
  { id: 'pelanggan', label: 'Pelanggan', icon: Users },
  { id: 'promo', label: 'Promo', icon: Tag },
  { id: 'fasilitas', label: 'Fasilitas & FnB', icon: Package },
  { id: 'pengguna', label: 'Pengguna', icon: ShieldCheck },
];

export const REPORT_NAV_ITEMS: Array<{ id: PageId; num: number; label: string }> = [
  { id: 'lap-1', num: 1, label: 'Lapangan Terlaris' },
  { id: 'lap-2', num: 2, label: 'Pelanggan Terbanyak' },
  { id: 'lap-3', num: 3, label: 'Pendapatan per Bulan' },
  { id: 'lap-4', num: 4, label: 'Fasilitas & FnB Terlaris' },
  { id: 'lap-5', num: 5, label: 'Jam Tersibuk' },
  { id: 'lap-6', num: 6, label: 'Batal & Tidak Hadir' },
  { id: 'lap-7', num: 7, label: 'Pelanggan Tidak Aktif' },
  { id: 'lap-8', num: 8, label: 'Belanja di Atas Rata-rata' },
  { id: 'lap-9', num: 9, label: 'Efektivitas Promo' },
  { id: 'lap-10', num: 10, label: 'Hari Kerja vs Akhir Pekan' },
];

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activePage,
  onSelectPage,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (page: PageId) => {
    onSelectPage(page);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-md bg-padel-700 flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 28 28"
              className="w-4.5 h-4.5 text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              aria-hidden="true"
            >
              <rect x="4" y="6" width="20" height="16" rx="1.5" />
              <line x1="14" y1="6" x2="14" y2="22" />
              <line x1="4" y1="14" x2="24" y2="14" strokeOpacity="0.55" />
            </svg>
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Padelin
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-500 hover:bg-slate-100"
          aria-label="Tutup menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Menu utama">
        <div>
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-md transition-colors whitespace-nowrap ${
              activePage === 'dashboard'
                ? 'bg-padel-50 text-padel-800 font-semibold'
                : 'text-slate-700 font-medium hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <LayoutDashboard
              className={`w-4 h-4 shrink-0 ${
                activePage === 'dashboard' ? 'text-padel-700' : 'text-slate-400'
              }`}
            />
            <span className="truncate">Dashboard</span>
          </button>
        </div>

        <div>
          <p className="px-3 mb-2 text-xs font-semibold text-slate-500">Kelola Data</p>
          <ul className="space-y-0.5">
            {CRUD_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-md transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-padel-50 text-padel-800 font-semibold'
                        : 'text-slate-700 font-medium hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-padel-700' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <p className="px-3 mb-2 text-xs font-semibold text-slate-500">Laporan</p>
          <ul className="space-y-0.5">
            {REPORT_NAV_ITEMS.map((item) => {
              const isActive = activePage === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-sm rounded-md transition-colors text-left ${
                      isActive
                        ? 'bg-padel-50 text-padel-800 font-semibold'
                        : 'text-slate-700 font-medium hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span
                      className={`w-5 text-xs font-mono tabular-nums shrink-0 ${
                        isActive ? 'text-padel-700 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      {String(item.num).padStart(2, '0')}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-50">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
