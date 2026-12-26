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
import { Booking, Court, Customer, PageId } from '../types';
import {
  MONTHS_ID,
  MONTHS_SHORT_ID,
  formatDateID,
  formatRupiah,
  formatRupiahShort,
  formatTime,
  getBookingTotal,
  getTodayISO,
  statusLabelBooking,
  statusTextClassBooking,
  sumCompletedRevenue,
} from '../utils/format';
import { CourtImage } from './ui/CourtImage';

type DashboardPeriod = 'hari-ini' | 'bulan-ini';

interface DashboardPageProps {
  courts: Court[];
  customers: Customer[];
  bookings: Booking[];
  onNavigate: (page: PageId) => void;
}

export function DashboardPage({
  courts,
  customers,
  bookings,
  onNavigate,
}: DashboardPageProps) {
  const [period, setPeriod] = useState<DashboardPeriod>('bulan-ini');
  const today = useMemo(() => new Date(), []);
  const todayISO = useMemo(() => getTodayISO(), []);
  const currentMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const currentMonthLabel = `${MONTHS_ID[today.getMonth()]} ${today.getFullYear()}`;

  const courtMap = useMemo(() => new Map(courts.map((c) => [c.id, c])), [courts]);
  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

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

  const displayedBookings = useMemo(() => {
    if (period === 'hari-ini') {
      return bookings
        .filter((b) => b.tanggal === todayISO)
        .sort((a, b) => a.jamMulai.localeCompare(b.jamMulai));
    }
    return bookings.slice(0, 6);
  }, [bookings, period, todayISO]);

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
            <h2 className="text-sm font-semibold text-slate-900">Lapangan Kami</h2>
            <button
              type="button"
              onClick={() => onNavigate('lapangan')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-padel-700 hover:text-padel-900 whitespace-nowrap shrink-0"
            >
              Kelola Lapangan
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3.5 flex-1">
            {courts.slice(0, 4).map((court) => (
              <div key={court.id} className="group flex flex-col">
                <div className="aspect-[4/3] w-full rounded-md overflow-hidden bg-slate-100 border border-slate-200">
                  <CourtImage
                    src={court.gambar}
                    alt={`${court.nama} (${court.kategori})`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    {court.nama}
                  </span>
                  <span
                    className={`text-xs font-medium shrink-0 ${
                      court.status === 'aktif' ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {court.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 capitalize truncate">
                  {court.kategori} ·{' '}
                  <span className="font-mono tabular-nums">
                    {formatRupiah(court.hargaPerJam)}/jam
                  </span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom bookings table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-slate-900">
            {period === 'hari-ini' ? `Booking Hari Ini (${formatDateID(todayISO)})` : 'Booking Terbaru'}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('booking')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-padel-700 hover:text-padel-900 whitespace-nowrap shrink-0"
          >
            Kelola Booking
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">ID</th>
                <th className="px-4 py-3 whitespace-nowrap">Pelanggan</th>
                <th className="px-4 py-3 whitespace-nowrap">Lapangan</th>
                <th className="px-4 py-3 whitespace-nowrap">Tanggal</th>
                <th className="px-4 py-3 whitespace-nowrap">Jam</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                <th className="px-4 py-3 whitespace-nowrap text-right">Total Harga</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedBookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    {period === 'hari-ini'
                      ? 'Belum ada booking untuk hari ini.'
                      : 'Belum ada data booking.'}
                  </td>
                </tr>
              ) : (
                displayedBookings.map((booking, idx) => (
                  <tr
                    key={booking.id}
                    className={`${idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'} hover:bg-padel-50/40 transition-colors`}
                  >
                    <td className="px-4 py-3 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                      {booking.id}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {customerMap.get(booking.pelangganId)?.nama ?? '-'}
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      {courtMap.get(booking.lapanganId)?.nama ?? '-'}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatDateID(booking.tanggal)}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatTime(booking.jamMulai)} - {formatTime(booking.jamSelesai)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={statusTextClassBooking(booking.status)}>
                        {statusLabelBooking(booking.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                      {formatRupiah(booking.totalHarga)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
