import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Booking, Court, Customer, Facility } from '../../types';
import {
  MONTHS_ID,
  MONTHS_SHORT_ID,
  calculateDurationHours,
  formatNumberID,
  formatRupiah,
  formatRupiahShort,
  getDefaultSixMonthRange,
} from '../../utils/format';
import {
  FILTER_INPUT_CLASS,
  FILTER_LABEL_CLASS,
  ReportLayout,
} from './ReportLayout';

const PAGE_SIZE = 10;

interface CommonProps {
  bookings: Booking[];
  courts: Court[];
  customers: Customer[];
  facilities: Facility[];
}

/* ===========================
 * LAPORAN 1: Lapangan Paling Banyak Disewa
 * =========================== */
export function Report1LapanganTerlaris({ bookings, courts }: CommonProps) {
  const defaultRange = useMemo(() => getDefaultSixMonthRange(), []);
  const defaults = {
    startDate: defaultRange.startDate,
    endDate: defaultRange.endDate,
    kategori: 'semua',
    status: 'selesai',
  };

  const [draft, setDraft] = useState(defaults);
  const [applied, setApplied] = useState(defaults);
  const [page, setPage] = useState(1);

  const rows = useMemo(() => {
    const courtList = courts.filter(
      (c) => applied.kategori === 'semua' || c.kategori === applied.kategori
    );
    const map = new Map<
      string,
      { court: Court; jumlahBooking: number; totalJam: number }
    >();
    courtList.forEach((c) => map.set(c.id, { court: c, jumlahBooking: 0, totalJam: 0 }));

    bookings.forEach((b) => {
      if (applied.startDate && b.tanggal < applied.startDate) return;
      if (applied.endDate && b.tanggal > applied.endDate) return;
      if (applied.status !== 'semua' && b.status !== applied.status) return;
      const entry = map.get(b.lapanganId);
      if (!entry) return;
      entry.jumlahBooking += 1;
      entry.totalJam += calculateDurationHours(b.jamMulai, b.jamSelesai);
    });

    const sorted = Array.from(map.values())
      .filter((r) => r.jumlahBooking > 0)
      .sort((a, b) => {
        if (b.jumlahBooking !== a.jumlahBooking) return b.jumlahBooking - a.jumlahBooking;
        return b.totalJam - a.totalJam;
      });

    return sorted.map((r, i) => ({
      peringkat: i + 1,
      id: r.court.id,
      lapangan: r.court.nama,
      kategori: r.court.kategori,
      jumlahBooking: r.jumlahBooking,
      totalJam: Math.round(r.totalJam * 10) / 10,
    }));
  }, [bookings, courts, applied]);

  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <ReportLayout
      title="1. Lapangan Paling Banyak Disewa"
      description="Menampilkan peringkat lapangan berdasarkan jumlah booking dan total jam pemakaian sesuai rentang tanggal, kategori, dan status."
      filters={
        <>
          <div>
            <label htmlFor="r1-start" className={FILTER_LABEL_CLASS}>Dari Tanggal</label>
            <input
              id="r1-start"
              type="date"
              value={draft.startDate}
              onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
              className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="r1-end" className={FILTER_LABEL_CLASS}>Sampai Tanggal</label>
            <input
              id="r1-end"
              type="date"
              value={draft.endDate}
              onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
              className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="r1-kat" className={FILTER_LABEL_CLASS}>Kategori Lapangan</label>
            <select
              id="r1-kat"
              value={draft.kategori}
              onChange={(e) => setDraft({ ...draft, kategori: e.target.value })}
              className={FILTER_INPUT_CLASS}
            >
              <option value="semua">Semua Kategori</option>
              <option value="indoor">Indoor</option>
              <option value="outdoor">Outdoor</option>
            </select>
          </div>
          <div>
            <label htmlFor="r1-status" className={FILTER_LABEL_CLASS}>Status Booking</label>
            <select
              id="r1-status"
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value })}
              className={FILTER_INPUT_CLASS}
            >
              <option value="semua">Semua Status</option>
              <option value="selesai">Selesai</option>
              <option value="dipesan">Dipesan</option>
              <option value="batal">Batal</option>
              <option value="no-show">Tidak Hadir</option>
            </select>
          </div>
        </>
      }
      onApply={() => {
        setApplied(draft);
        setPage(1);
      }}
      onReset={() => {
        setDraft(defaults);
        setApplied(defaults);
        setPage(1);
      }}
      isEmpty={rows.length === 0}
      totalRows={rows.length}
      pageSize={PAGE_SIZE}
      currentPage={page}
      onPageChange={setPage}
      chart={
        <div>
          <h2 className="text-sm font-semibold text-slate-800 mb-3">
            Jumlah Booking per Lapangan
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 24, left: 12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis type="category" dataKey="lapangan" width={88} tick={{ fontSize: 12, fill: '#0f172a' }} />
                <Tooltip
                  formatter={(value) => [`${value} booking`, 'Jumlah Booking']}
                  contentStyle={{ borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="jumlahBooking" name="Jumlah Booking" fill="#0f5132" radius={[0, 4, 4, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      }
      table={
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3 whitespace-nowrap w-24">Peringkat</th>
              <th className="px-4 py-3 whitespace-nowrap">Lapangan</th>
              <th className="px-4 py-3 whitespace-nowrap">Kategori</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Jumlah Booking</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Total Jam</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.map((row, idx) => (
              <tr key={row.id} className={idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                <td className="px-4 py-3 font-mono tabular-nums text-slate-700">{row.peringkat}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{row.lapangan}</td>
                <td className="px-4 py-3 capitalize text-slate-700">{row.kategori}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                  {row.jumlahBooking}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                  {formatNumberID(row.totalJam, row.totalJam % 1 === 0 ? 0 : 1)} jam
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    />
  );
}

/* ===========================
 * LAPORAN 2: Pelanggan dengan Booking Terbanyak
 * =========================== */
export function Report2PelangganTerbanyak({ bookings, customers }: CommonProps) {
  const defaultRange = useMemo(() => getDefaultSixMonthRange(), []);
  const defaults = {
    startDate: defaultRange.startDate,
    endDate: defaultRange.endDate,
    minBooking: '1',
  };

  const [draft, setDraft] = useState(defaults);
  const [applied, setApplied] = useState(defaults);
  const [page, setPage] = useState(1);

  const rows = useMemo(() => {
    const minB = Math.max(0, Number(applied.minBooking) || 0);
    const custMap = new Map(customers.map((c) => [c.id, c]));
    const stats = new Map<string, { customer: Customer; jumlahBooking: number; totalBelanja: number }>();

    bookings.forEach((b) => {
      if (b.status !== 'selesai') return;
      if (applied.startDate && b.tanggal < applied.startDate) return;
      if (applied.endDate && b.tanggal > applied.endDate) return;
      const cust = custMap.get(b.pelangganId);
      if (!cust) return;
      const curr = stats.get(cust.id) || { customer: cust, jumlahBooking: 0, totalBelanja: 0 };
      curr.jumlahBooking += 1;
      curr.totalBelanja += b.totalHarga;
      stats.set(cust.id, curr);
    });

    const sorted = Array.from(stats.values())
      .filter((s) => s.jumlahBooking >= minB)
      .sort((a, b) => {
        if (b.jumlahBooking !== a.jumlahBooking) return b.jumlahBooking - a.jumlahBooking;
        return b.totalBelanja - a.totalBelanja;
      });

    return sorted.map((s, idx) => ({
      peringkat: idx + 1,
      id: s.customer.id,
      pelanggan: s.customer.nama,
      jumlahBooking: s.jumlahBooking,
      totalBelanja: s.totalBelanja,
    }));
  }, [bookings, customers, applied]);

  const chartData = rows.slice(0, 10);
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <ReportLayout
      title="2. Pelanggan dengan Booking Terbanyak"
      description="Menampilkan peringkat pelanggan dengan transaksi berstatus selesai terbanyak beserta total belanja pada periode yang dipilih."
      filters={
        <>
          <div>
            <label htmlFor="r2-start" className={FILTER_LABEL_CLASS}>Dari Tanggal</label>
            <input
              id="r2-start"
              type="date"
              value={draft.startDate}
              onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
              className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="r2-end" className={FILTER_LABEL_CLASS}>Sampai Tanggal</label>
            <input
              id="r2-end"
              type="date"
              value={draft.endDate}
              onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
              className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="r2-min" className={FILTER_LABEL_CLASS}>Minimal Booking</label>
            <input
              id="r2-min"
              type="number"
              min="0"
              value={draft.minBooking}
              onChange={(e) => setDraft({ ...draft, minBooking: e.target.value })}
              className={`${FILTER_INPUT_CLASS} w-28 font-mono tabular-nums`}
            />
          </div>
        </>
      }
      onApply={() => {
        setApplied(draft);
        setPage(1);
      }}
      onReset={() => {
        setDraft(defaults);
        setApplied(defaults);
        setPage(1);
      }}
      isEmpty={rows.length === 0}
      totalRows={rows.length}
      pageSize={PAGE_SIZE}
      currentPage={page}
      onPageChange={setPage}
      chart={
        <div>
          <h2 className="text-sm font-semibold text-slate-800 mb-3">
            10 Pelanggan Teratas berdasarkan Jumlah Booking
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 24, left: 16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis type="category" dataKey="pelanggan" width={140} tick={{ fontSize: 12, fill: '#0f172a' }} />
                <Tooltip
                  formatter={(value) => [`${value} booking`, 'Jumlah Booking']}
                  contentStyle={{ borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="jumlahBooking" name="Jumlah Booking" fill="#15623c" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      }
      table={
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3 whitespace-nowrap w-24">Peringkat</th>
              <th className="px-4 py-3 whitespace-nowrap">Pelanggan</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Jumlah Booking</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Total Belanja</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.map((row, idx) => (
              <tr key={row.id} className={idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                <td className="px-4 py-3 font-mono tabular-nums text-slate-700">{row.peringkat}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{row.pelanggan}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                  {row.jumlahBooking}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900 font-medium">
                  {formatRupiah(row.totalBelanja)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    />
  );
}

/* ===========================
 * LAPORAN 3: Pendapatan per Bulan
 * =========================== */
export function Report3PendapatanBulanan({ bookings }: CommonProps) {
  const availableYears = useMemo(() => {
    const years = new Set<string>();
    bookings.forEach((b) => {
      if (b.tanggal) years.add(b.tanggal.slice(0, 4));
    });
    const list = Array.from(years).sort((a, b) => b.localeCompare(a));
    return list.length > 0 ? list : [String(new Date().getFullYear())];
  }, [bookings]);

  const defaults = {
    tahun: availableYears.find((y) => y <= String(new Date().getFullYear())) ?? availableYears[0],
    metodeBayar: 'semua',
  };

  const [draft, setDraft] = useState(defaults);
  const [applied, setApplied] = useState(defaults);
  const [page, setPage] = useState(1);

  const rows = useMemo(() => {
    const bucket = new Map<
      number,
      { sewaLapangan: number; fasilitasTambahan: number; potonganPromo: number; totalPendapatan: number }
    >();

    bookings.forEach((b) => {
      if (b.status !== 'selesai') return;
      if (!b.tanggal.startsWith(`${applied.tahun}-`)) return;
      if (applied.metodeBayar !== 'semua' && b.metodeBayar !== applied.metodeBayar) return;
      const monthIdx = parseInt(b.tanggal.slice(5, 7), 10) - 1;
      const curr = bucket.get(monthIdx) || {
        sewaLapangan: 0,
        fasilitasTambahan: 0,
        potonganPromo: 0,
        totalPendapatan: 0,
      };
      curr.sewaLapangan += b.subtotalLapangan;
      curr.fasilitasTambahan += b.subtotalFasilitas;
      curr.potonganPromo += b.potonganPromo;
      curr.totalPendapatan += b.totalHarga;
      bucket.set(monthIdx, curr);
    });

    return Array.from(bucket.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([monthIdx, val]) => ({
        monthIdx,
        bulan: `${MONTHS_ID[monthIdx]} ${applied.tahun}`,
        bulanPendek: MONTHS_SHORT_ID[monthIdx],
        ...val,
      }));
  }, [bookings, applied]);

  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <ReportLayout
      title="3. Pendapatan per Bulan"
      description="Menampilkan rincian pendapatan bulanan dari sewa lapangan, fasilitas tambahan, dan potongan promo untuk booking berstatus selesai."
      filters={
        <>
          <div>
            <label htmlFor="r3-tahun" className={FILTER_LABEL_CLASS}>Tahun</label>
            <select
              id="r3-tahun"
              value={draft.tahun}
              onChange={(e) => setDraft({ ...draft, tahun: e.target.value })}
              className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="r3-metode" className={FILTER_LABEL_CLASS}>Metode Bayar</label>
            <select
              id="r3-metode"
              value={draft.metodeBayar}
              onChange={(e) => setDraft({ ...draft, metodeBayar: e.target.value })}
              className={FILTER_INPUT_CLASS}
            >
              <option value="semua">Semua Metode</option>
              <option value="tunai">Tunai</option>
              <option value="transfer">Transfer</option>
              <option value="QRIS">QRIS</option>
              <option value="e-wallet">E-Wallet</option>
            </select>
          </div>
        </>
      }
      onApply={() => {
        setApplied(draft);
        setPage(1);
      }}
      onReset={() => {
        setDraft(defaults);
        setApplied(defaults);
        setPage(1);
      }}
      isEmpty={rows.length === 0}
      totalRows={rows.length}
      pageSize={PAGE_SIZE}
      currentPage={page}
      onPageChange={setPage}
      chart={
        <div>
          <h2 className="text-sm font-semibold text-slate-800 mb-3">
            Komposisi Sewa Lapangan vs Fasilitas Tambahan
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 8, right: 16, left: 16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="bulanPendek" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tickFormatter={(v) => formatRupiahShort(Number(v))} tick={{ fontSize: 12, fill: '#475569' }} width={78} />
                <Tooltip
                  formatter={(value, name) => [formatRupiah(Number(value)), String(name)]}
                  contentStyle={{ borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="sewaLapangan" name="Sewa Lapangan" stackId="a" fill="#0f5132" />
                <Bar dataKey="fasilitasTambahan" name="Fasilitas Tambahan" stackId="a" fill="#4f9b73" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      }
      table={
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3 whitespace-nowrap">Bulan</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Sewa Lapangan</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Fasilitas Tambahan</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Potongan Promo</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Total Pendapatan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.map((row, idx) => (
              <tr key={row.monthIdx} className={idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">{row.bulan}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                  {formatRupiah(row.sewaLapangan)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                  {formatRupiah(row.fasilitasTambahan)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-rose-700 whitespace-nowrap">
                  {row.potonganPromo > 0 ? `-${formatRupiah(row.potonganPromo)}` : formatRupiah(0)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                  {formatRupiah(row.totalPendapatan)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    />
  );
}

/* ===========================
 * LAPORAN 4: Fasilitas Tambahan Paling Sering Disewa
 * =========================== */
export function Report4FasilitasTerlaris({ bookings, courts, facilities }: CommonProps) {
  const defaultRange = useMemo(() => getDefaultSixMonthRange(), []);
  const defaults = {
    startDate: defaultRange.startDate,
    endDate: defaultRange.endDate,
    fasilitasId: 'semua',
    kategori: 'semua',
  };

  const [draft, setDraft] = useState(defaults);
  const [applied, setApplied] = useState(defaults);
  const [page, setPage] = useState(1);

  const rows = useMemo(() => {
    const courtMap = new Map(courts.map((c) => [c.id, c]));
    const facMap = new Map(facilities.map((f) => [f.id, f]));
    const agg = new Map<string, { nama: string; totalQty: number; bookingIds: Set<string>; pendapatan: number }>();

    bookings.forEach((b) => {
      if (b.status !== 'selesai') return;
      if (applied.startDate && b.tanggal < applied.startDate) return;
      if (applied.endDate && b.tanggal > applied.endDate) return;
      const court = courtMap.get(b.lapanganId);
      if (applied.kategori !== 'semua' && court?.kategori !== applied.kategori) return;

      b.fasilitasTambahan.forEach((addon) => {
        if (applied.fasilitasId !== 'semua' && addon.fasilitasId !== applied.fasilitasId) return;
        const fac = facMap.get(addon.fasilitasId);
        if (!fac) return;
        const curr = agg.get(fac.id) || {
          nama: fac.nama,
          totalQty: 0,
          bookingIds: new Set<string>(),
          pendapatan: 0,
        };
        curr.totalQty += addon.qty;
        curr.bookingIds.add(b.id);
        curr.pendapatan += addon.qty * addon.hargaSatuan;
        agg.set(fac.id, curr);
      });
    });

    return Array.from(agg.entries())
      .map(([id, val]) => ({
        id,
        fasilitas: val.nama,
        totalQty: val.totalQty,
        jumlahBooking: val.bookingIds.size,
        pendapatan: val.pendapatan,
      }))
      .sort((a, b) => b.totalQty - a.totalQty);
  }, [bookings, courts, facilities, applied]);

  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <ReportLayout
      title="4. Fasilitas Tambahan Paling Sering Disewa"
      description="Menampilkan total kuantitas, jumlah transaksi, dan pendapatan setiap fasilitas tambahan dari booking berstatus selesai."
      filters={
        <>
          <div>
            <label htmlFor="r4-start" className={FILTER_LABEL_CLASS}>Dari Tanggal</label>
            <input
              id="r4-start"
              type="date"
              value={draft.startDate}
              onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
              className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="r4-end" className={FILTER_LABEL_CLASS}>Sampai Tanggal</label>
            <input
              id="r4-end"
              type="date"
              value={draft.endDate}
              onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
              className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="r4-fas" className={FILTER_LABEL_CLASS}>Fasilitas</label>
            <select
              id="r4-fas"
              value={draft.fasilitasId}
              onChange={(e) => setDraft({ ...draft, fasilitasId: e.target.value })}
              className={FILTER_INPUT_CLASS}
            >
              <option value="semua">Semua Fasilitas</option>
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>{f.nama}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="r4-kat" className={FILTER_LABEL_CLASS}>Kategori Lapangan</label>
            <select
              id="r4-kat"
              value={draft.kategori}
              onChange={(e) => setDraft({ ...draft, kategori: e.target.value })}
              className={FILTER_INPUT_CLASS}
            >
              <option value="semua">Semua Kategori</option>
              <option value="indoor">Indoor</option>
              <option value="outdoor">Outdoor</option>
            </select>
          </div>
        </>
      }
      onApply={() => {
        setApplied(draft);
        setPage(1);
      }}
      onReset={() => {
        setDraft(defaults);
        setApplied(defaults);
        setPage(1);
      }}
      isEmpty={rows.length === 0}
      totalRows={rows.length}
      pageSize={PAGE_SIZE}
      currentPage={page}
      onPageChange={setPage}
      chart={
        <div>
          <h2 className="text-sm font-semibold text-slate-800 mb-3">
            Total Kuantitas per Fasilitas Tambahan
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="fasilitas" tick={{ fontSize: 12, fill: '#334155' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(value) => [`${value} item`, 'Total Qty']}
                  contentStyle={{ borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="totalQty" name="Total Qty" fill="#0f5132" radius={[4, 4, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      }
      table={
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3 whitespace-nowrap">Fasilitas</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Total Qty</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Jumlah Booking</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Pendapatan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.map((row, idx) => (
              <tr key={row.id} className={idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                <td className="px-4 py-3 font-medium text-slate-900">{row.fasilitas}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">{row.totalQty}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">{row.jumlahBooking}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-slate-900">
                  {formatRupiah(row.pendapatan)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    />
  );
}

/* ===========================
 * LAPORAN 5: Jam Tersibuk
 * =========================== */
export function Report5JamTersibuk({ bookings, courts }: CommonProps) {
  const defaultRange = useMemo(() => getDefaultSixMonthRange(), []);
  const defaults = {
    startDate: defaultRange.startDate,
    endDate: defaultRange.endDate,
    kategori: 'semua',
  };

  const [draft, setDraft] = useState(defaults);
  const [applied, setApplied] = useState(defaults);
  const [page, setPage] = useState(1);

  const rows = useMemo(() => {
    const courtMap = new Map(courts.map((c) => [c.id, c]));
    const bucket = new Map<string, number>();

    bookings.forEach((b) => {
      if (b.status !== 'selesai' && b.status !== 'dipesan') return;
      if (applied.startDate && b.tanggal < applied.startDate) return;
      if (applied.endDate && b.tanggal > applied.endDate) return;
      const court = courtMap.get(b.lapanganId);
      if (applied.kategori !== 'semua' && court?.kategori !== applied.kategori) return;
      const hourKey = `${b.jamMulai.slice(0, 2)}:00`;
      bucket.set(hourKey, (bucket.get(hourKey) || 0) + 1);
    });

    return Array.from(bucket.entries())
      .map(([jamMulai, jumlahBooking]) => ({ jamMulai, jumlahBooking }))
      .sort((a, b) => a.jamMulai.localeCompare(b.jamMulai));
  }, [bookings, courts, applied]);

  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <ReportLayout
      title="5. Jam Tersibuk"
      description="Menampilkan distribusi jumlah booking (status selesai dan dipesan) berdasarkan jam mulai untuk melihat jam paling ramai."
      filters={
        <>
          <div>
            <label htmlFor="r5-start" className={FILTER_LABEL_CLASS}>Dari Tanggal</label>
            <input
              id="r5-start"
              type="date"
              value={draft.startDate}
              onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
              className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="r5-end" className={FILTER_LABEL_CLASS}>Sampai Tanggal</label>
            <input
              id="r5-end"
              type="date"
              value={draft.endDate}
              onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
              className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="r5-kat" className={FILTER_LABEL_CLASS}>Kategori Lapangan</label>
            <select
              id="r5-kat"
              value={draft.kategori}
              onChange={(e) => setDraft({ ...draft, kategori: e.target.value })}
              className={FILTER_INPUT_CLASS}
            >
              <option value="semua">Semua Kategori</option>
              <option value="indoor">Indoor</option>
              <option value="outdoor">Outdoor</option>
            </select>
          </div>
        </>
      }
      onApply={() => {
        setApplied(draft);
        setPage(1);
      }}
      onReset={() => {
        setDraft(defaults);
        setApplied(defaults);
        setPage(1);
      }}
      isEmpty={rows.length === 0}
      totalRows={rows.length}
      pageSize={PAGE_SIZE}
      currentPage={page}
      onPageChange={setPage}
      chart={
        <div>
          <h2 className="text-sm font-semibold text-slate-800 mb-3">
            Jumlah Booking per Jam Mulai
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 8, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="jamMulai" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(value) => [`${value} booking`, 'Jumlah Booking']}
                  labelFormatter={(label) => `Jam ${label}`}
                  contentStyle={{ borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="jumlahBooking" name="Jumlah Booking" fill="#1f7a4c" radius={[4, 4, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      }
      table={
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3 whitespace-nowrap">Jam Mulai</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Jumlah Booking</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.map((row, idx) => (
              <tr key={row.jamMulai} className={idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                <td className="px-4 py-3 font-mono tabular-nums font-medium text-slate-900">
                  {row.jamMulai}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                  {row.jumlahBooking}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    />
  );
}
