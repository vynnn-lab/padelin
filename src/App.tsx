import { useMemo, useState } from 'react';
import { api, AppData, setToken } from './api';
import { LogOut, Menu } from 'lucide-react';
import {
  AdminUser,
  Booking,
  Court,
  Customer,
  Facility,
  PageId,
  Promo,
} from './types';
import { LoginPage } from './components/LoginPage';
import { DashboardPage } from './components/DashboardPage';
import { CRUD_NAV_ITEMS, REPORT_NAV_ITEMS, Sidebar } from './components/Sidebar';
import { LapanganPage } from './components/crud/LapanganPage';
import { PelangganPage } from './components/crud/PelangganPage';
import { PromoPage } from './components/crud/PromoPage';
import { FasilitasPage } from './components/crud/FasilitasPage';
import { PenggunaPage } from './components/crud/PenggunaPage';
import { BookingPage } from './components/crud/BookingPage';
import {
  Report1LapanganTerlaris,
  Report2PelangganTerbanyak,
  Report3PendapatanBulanan,
  Report4FasilitasTerlaris,
  Report5JamTersibuk,
} from './components/reports/ReportsPart1';
import {
  Report6BatalNoShow,
  Report7PelangganTidakAktif,
  Report8BelanjaDiatasRata,
  Report9EfektivitasPromo,
  Report10HariKerjaVsAkhirPekan,
} from './components/reports/ReportsPart2';

export default function App() {
  const [data, setData] = useState<AppData>({
    courts: [], customers: [], promos: [], facilities: [], users: [], bookings: [],
  });
  const { courts, customers, promos, facilities, users, bookings } = data;

  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const breadcrumb = useMemo(() => {
    if (activePage === 'dashboard') return { group: 'Utama', page: 'Dashboard' };
    const crudMatch = CRUD_NAV_ITEMS.find((item) => item.id === activePage);
    if (crudMatch) return { group: 'Kelola Data', page: crudMatch.label };
    const reportMatch = REPORT_NAV_ITEMS.find((item) => item.id === activePage);
    if (reportMatch) return { group: 'Laporan', page: reportMatch.label };
    return { group: 'Utama', page: 'Dashboard' };
  }, [activePage]);

  // Semua perubahan disimpan ke database, lalu data dimuat ulang
  const reload = async () => {
    const next = await api<AppData>('GET', '/data');
    setData(next);
    setCurrentUser((u) => (u ? next.users.find((x) => x.id === u.id) ?? u : u));
  };

  const mutate = async (method: string, path: string, body?: unknown) => {
    try {
      await api(method, path, body);
    } catch (err) {
      window.alert((err as Error).message);
    }
    await reload().catch((err) => window.alert((err as Error).message));
  };

  const saver = (entity: string) => (item: { id: string }, isEdit: boolean) =>
    void mutate(isEdit ? 'PUT' : 'POST', isEdit ? `/${entity}/${item.id}` : `/${entity}`, item);

  const handleLogin = async (username: string, password: string) => {
    const res = await api<{ token: string; user: AdminUser }>('POST', '/login', { username, password });
    setToken(res.token);
    setData(await api<AppData>('GET', '/data'));
    setCurrentUser(res.user);
    setActivePage('dashboard');
  };

  if (!currentUser) {
    return (
      <LoginPage onLogin={handleLogin} />
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6f8] flex">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 shrink-0"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-slate-500 whitespace-nowrap">{breadcrumb.group}</span>
              <span className="text-slate-300" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">{breadcrumb.page}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="text-sm font-medium text-slate-700 whitespace-nowrap hidden sm:inline">
              {currentUser.nama}
            </span>
            <button
              type="button"
              onClick={() => {
                void api('POST', '/logout').catch(() => {});
                setToken('');
                setCurrentUser(null);
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4 text-slate-500" />
              Keluar
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1400px] w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardPage
              courts={courts}
              customers={customers}
              bookings={bookings}
              onNavigate={setActivePage}
            />
          )}
          {activePage === 'lapangan' && (
            <LapanganPage
              courts={courts}
              onSave={saver('lapangan')}
            />
          )}
          {activePage === 'pelanggan' && (
            <PelangganPage
              customers={customers}
              onSave={saver('pelanggan')}
            />
          )}
          {activePage === 'promo' && (
            <PromoPage
              promos={promos}
              onSave={saver('promo')}
            />
          )}
          {activePage === 'fasilitas' && (
            <FasilitasPage
              facilities={facilities}
              onSave={saver('fasilitas')}
            />
          )}
          {activePage === 'pengguna' && (
            <PenggunaPage
              users={users}
              currentUserId={currentUser.id}
              onSave={saver('pengguna')}
            />
          )}
          {activePage === 'booking' && (
            <BookingPage
              bookings={bookings}
              courts={courts}
              customers={customers}
              promos={promos}
              facilities={facilities}
              onSave={saver('booking')}
            />
          )}

          {activePage === 'lap-1' && (
            <Report1LapanganTerlaris
              bookings={bookings}
              courts={courts}
              customers={customers}
              facilities={facilities}
            />
          )}
          {activePage === 'lap-2' && (
            <Report2PelangganTerbanyak
              bookings={bookings}
              courts={courts}
              customers={customers}
              facilities={facilities}
            />
          )}
          {activePage === 'lap-3' && (
            <Report3PendapatanBulanan
              bookings={bookings}
              courts={courts}
              customers={customers}
              facilities={facilities}
            />
          )}
          {activePage === 'lap-4' && (
            <Report4FasilitasTerlaris
              bookings={bookings}
              courts={courts}
              customers={customers}
              facilities={facilities}
            />
          )}
          {activePage === 'lap-5' && (
            <Report5JamTersibuk
              bookings={bookings}
              courts={courts}
              customers={customers}
              facilities={facilities}
            />
          )}
          {activePage === 'lap-6' && (
            <Report6BatalNoShow
              bookings={bookings}
              courts={courts}
              customers={customers}
              promos={promos}
            />
          )}
          {activePage === 'lap-7' && (
            <Report7PelangganTidakAktif
              bookings={bookings}
              courts={courts}
              customers={customers}
              promos={promos}
            />
          )}
          {activePage === 'lap-8' && (
            <Report8BelanjaDiatasRata
              bookings={bookings}
              courts={courts}
              customers={customers}
              promos={promos}
            />
          )}
          {activePage === 'lap-9' && (
            <Report9EfektivitasPromo
              bookings={bookings}
              courts={courts}
              customers={customers}
              promos={promos}
            />
          )}
          {activePage === 'lap-10' && (
            <Report10HariKerjaVsAkhirPekan
              bookings={bookings}
              courts={courts}
              customers={customers}
              promos={promos}
            />
          )}
        </main>
      </div>
    </div>
  );
}
