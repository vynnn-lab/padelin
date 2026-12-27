import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight } from 'lucide-react';
import { Booking, Court, Customer, Facility, PageId } from '../types';
import {
  MONTHS_ID,
  MONTHS_SHORT_ID,
  formatDateID,
  formatRupiah,
  formatRupiahShort,
  getBookingTotal,
  getTodayISO,
  sumCompletedRevenue,
} from '../utils/format';
import { DashboardSchedule, SlotBooking } from './DashboardSchedule';

const STOK_MENIPIS = 10;

type DashboardPeriod = 'hari-ini' | 'bulan-ini';

interface DashboardPageProps {
  courts: Court[];
  customers: Customer[];
  bookings: Booking[];
  onNavigate: (page: PageId) => void;
  facilities: Facility[];
  onSelectBooking: (id: string) => void;
  onSelectSlot: (slot: SlotBooking) => void;
}

export function DashboardPage({
  courts,
  customers,
  bookings,
  onNavigate,
  onSelectSlot,
  facilities,
  onSelectBooking,
}: DashboardPageProps) {
  // FnB ditaruh di atas, yang stoknya paling sedikit lebih dulu
  const stockItems = facilities
    .filter((f) => f.status === 'aktif')
    .sort((a, b) => Number(a.jenis !== 'fnb') - Number(b.jenis !== 'fnb') || a.stok - b.stok);
  const [period, setPeriod] = useState<DashboardPeriod>('bulan-ini');
  const today = useMemo(() => new Date(), []);
  const todayISO = useMemo(() => getTodayISO(), []);
  const currentMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const currentMonthLabel = `${MONTHS_ID[today.getMonth()]} ${today.getFullYear()}`;


  const kpis = useMemo(() => {
    const periodBookings =
      period === 'hari-ini'
        ? bookings.filter((b) => b.tanggal === todayISO)
        : bookings.filter((b) => b.tanggal.startsWith(currentMonthKey));

    const revenuePeriod = sumCompletedRevenue(periodBookings);
    const selesaiCount = periodBookings.filter((b) => b.status === 'selesai').length;
    const dipesanCount = periodBookings.filter((b) => b.status === 'dipesan').length;

    const activeCourts = courts.filter((c) => c.status === 'aktif').length;
    const indoorCourts = courts.filter((c) => c.kategori === 'indoor').length;
    const outdoorCourts = courts.filter((c) => c.kategori === 'outdoor').length;


    return {
      revenuePeriod,
      totalPeriodBookings: periodBookings.length,
      selesaiCount,
      dipesanCount,
      activeCourts,
      indoorCourts,
      outdoorCourts,
    };
  }, [bookings, courts, customers, period, todayISO, currentMonthKey]);

  const revenueChartData = useMemo(() => {
    const months: Array<{ key: string; label: string; pendapatan: number }> = [];
    for (let offset = 5; offset >= 0; offset--) {
      const dt = new Date(today.getFullYear(), today.getMonth() - offset, 1);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      months.push({
        key,
        label: MONTHS_SHORT_ID[dt.getMonth()],
        pendapatan: 0,
      });
    }

    const bucket = new Map(months.map((m) => [m.key, m]));
    bookings.forEach((b) => {
      if (b.status !== 'selesai') return;
      const key = b.tanggal.slice(0, 7);
      const entry = bucket.get(key);
      if (entry) entry.pendapatan += getBookingTotal(b);
    });

    return months;
  }, [bookings, today]);

  const totalSixMonthRevenue = useMemo(
    () => revenueChartData.reduce((sum, m) => sum + m.pendapatan, 0),
    [revenueChartData]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Ringkasan operasional lapangan, booking, dan pendapatan Padelin.
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto"
          role="group"
          aria-label="Pilih periode ringkasan"
        >
          <button
            type="button"
            onClick={() => setPeriod('hari-ini')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              period === 'hari-ini'
                ? 'bg-white text-padel-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Hari Ini
          </button>
          <button
            type="button"
            onClick={() => setPeriod('bulan-ini')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              period === 'bulan-ini'
                ? 'bg-white text-padel-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Bulan Ini
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-600">
            {period === 'hari-ini' ? 'Pendapatan Hari Ini' : 'Pendapatan Bulan Ini'}
          </p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-padel-800 tracking-tight">
            {formatRupiah(kpis.revenuePeriod)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {period === 'hari-ini' ? formatDateID(todayISO) : currentMonthLabel} · status selesai
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-600">
            {period === 'hari-ini' ? 'Booking Hari Ini' : 'Booking Bulan Ini'}
          </p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 tracking-tight">
            {kpis.totalPeriodBookings}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {kpis.selesaiCount} selesai · {kpis.dipesanCount} dipesan
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-600">Lapangan Aktif</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 tracking-tight">
            {kpis.activeCourts} / {courts.length}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {kpis.indoorCourts} indoor · {kpis.outdoorCourts} outdoor
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-600">Pelanggan Terdaftar</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 tracking-tight">
            {customers.length}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">pelanggan</p>
        </div>
      </div>

      {/* Middle 2-column section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Pendapatan 6 Bulan Terakhir
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                Total: {formatRupiah(totalSixMonthRevenue)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('lap-3')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-padel-700 hover:text-padel-900 whitespace-nowrap shrink-0"
            >
              Lihat Laporan
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 min-h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueChartData} margin={{ top: 8, right: 12, left: 8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis
                  tickFormatter={(v) => formatRupiahShort(Number(v))}
                  tick={{ fontSize: 12, fill: '#475569' }}
                  width={76}
                />
                <Tooltip
                  formatter={(value) => [formatRupiah(Number(value)), 'Pendapatan']}
                  contentStyle={{ borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Bar
                  dataKey="pendapatan"
                  name="Pendapatan"
                  fill="#0f5132"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Stok Fasilitas &amp; FnB</h2>
            <button
              type="button"
              onClick={() => onNavigate('fasilitas')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-padel-700 hover:text-padel-900 whitespace-nowrap shrink-0"
            >
              Kelola Stok
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <ul className="divide-y divide-slate-100 overflow-y-auto max-h-[300px]">
            {stockItems.map((item) => {
              const menipis = item.jenis === 'fnb' && item.stok <= STOK_MENIPIS;
              return (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{item.nama}</p>
                    <p className="text-xs text-slate-500">
                      {item.jenis === 'fnb' ? 'FnB · sisa stok' : 'Sewa · total unit'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-sm font-semibold font-mono tabular-nums ${menipis ? 'text-rose-600' : 'text-slate-900'}`}>
                      {item.stok} {item.satuan}
                    </p>
                    {menipis && (
                      <p className="text-xs font-medium text-rose-600">{item.stok === 0 ? 'Habis' : 'Menipis'}</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Kalender jadwal harian */}
      <DashboardSchedule
        courts={courts}
        customers={customers}
        bookings={bookings}
        onSelectSlot={onSelectSlot}
        onSelectBooking={onSelectBooking}
        onManage={() => onNavigate('booking')}
      />
    </div>
  );
}
