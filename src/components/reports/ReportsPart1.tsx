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
import { useLaporan } from './useLaporan';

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

  const [applied, setApplied] = useState(defaults);
  const [page, setPage] = useState(1);
  const draft = applied;
  // Filter langsung diterapkan begitu diubah, kembali ke halaman 1
  const setDraft = (next: typeof defaults) => {
    setApplied(next);
    setPage(1);
  };

  const data = useLaporan<any[]>(1, applied);
  const rows = useMemo(
    () => (data ?? []).map((r, i) => ({ peringkat: i + 1, ...r })),
    [data]
  );

  if (!data) return null; // menunggu hasil query

  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <ReportLayout
      title="Lapangan Paling Banyak Disewa"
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
      onReset={() => setDraft(defaults)}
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

  const [applied, setApplied] = useState(defaults);
  const [page, setPage] = useState(1);
  const draft = applied;
  // Filter langsung diterapkan begitu diubah, kembali ke halaman 1
  const setDraft = (next: typeof defaults) => {
    setApplied(next);
    setPage(1);
  };

  const data = useLaporan<any[]>(2, applied);
  const rows = useMemo(
    () => (data ?? []).map((r, i) => ({ peringkat: i + 1, ...r })),
    [data]
  );

  if (!data) return null; // menunggu hasil query

  const chartData = rows.slice(0, 10);
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <ReportLayout
      title="Pelanggan dengan Booking Terbanyak"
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
      onReset={() => setDraft(defaults)}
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
    tahun: availableYears.includes('2026') ? '2026' : availableYears[0],
    bulanAwal: '1',
    bulanAkhir: '12',
    metodeBayar: 'semua',
  };

  const [applied, setApplied] = useState(defaults);
  const [page, setPage] = useState(1);
  const draft = applied;
  // Filter langsung diterapkan begitu diubah, kembali ke halaman 1
  const setDraft = (next: typeof defaults) => {
    setApplied(next);
    setPage(1);
  };

  const data = useLaporan<any[]>(3, applied);
  const rows = useMemo(
    () => (data ?? []).map((r, i) => ({
      ...r,
      bulan: `${MONTHS_ID[r.monthIdx]} ${applied.tahun}`,
      bulanPendek: MONTHS_SHORT_ID[r.monthIdx],
    })),
    [data]
  );

  const totalPeriode = rows.reduce((sum, r) => sum + r.totalPendapatan, 0);

  if (!data) return null; // menunggu hasil query

  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <ReportLayout
      title="Pendapatan per Bulan"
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
            <label htmlFor="r3-awal" className={FILTER_LABEL_CLASS}>Dari Bulan</label>
            <select
              id="r3-awal"
              value={draft.bulanAwal}
              onChange={(e) => setDraft({ ...draft, bulanAwal: e.target.value })}
              className={FILTER_INPUT_CLASS}
            >
              {MONTHS_ID.map((nama, idx) => (
                <option key={nama} value={String(idx + 1)}>{nama}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="r3-akhir" className={FILTER_LABEL_CLASS}>Sampai Bulan</label>
            <select
              id="r3-akhir"
              value={draft.bulanAkhir}
              onChange={(e) => setDraft({ ...draft, bulanAkhir: e.target.value })}
              className={FILTER_INPUT_CLASS}
            >
              {MONTHS_ID.map((nama, idx) => (
                <option key={nama} value={String(idx + 1)}>{nama}</option>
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
      onReset={() => setDraft(defaults)}
      isEmpty={rows.length === 0}
      totalRows={rows.length}
      pageSize={PAGE_SIZE}
      currentPage={page}
      onPageChange={setPage}
      aboveTable={
        <div className="bg-white border border-slate-200 rounded-lg px-5 py-4 max-w-xs">
          <p className="text-xs font-medium text-slate-600">
            Total pendapatan {MONTHS_ID[Number(applied.bulanAwal) - 1]}
            {applied.bulanAwal !== applied.bulanAkhir && `–${MONTHS_ID[Number(applied.bulanAkhir) - 1]}`} {applied.tahun}
          </p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-padel-800">
            {formatRupiah(totalPeriode)}
          </p>
        </div>
      }
      chart={
        <div>
          <h2 className="text-sm font-semibold text-slate-800 mb-3">
            Komposisi Sewa Lapangan vs Fasilitas &amp; FnB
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
                <Bar dataKey="fasilitasTambahan" name="Fasilitas & FnB" stackId="a" fill="#4f9b73" radius={[4, 4, 0, 0]} />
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
              <th className="px-4 py-3 whitespace-nowrap text-right">Fasilitas &amp; FnB</th>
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

  const [applied, setApplied] = useState(defaults);
  const [page, setPage] = useState(1);
  const draft = applied;
  // Filter langsung diterapkan begitu diubah, kembali ke halaman 1
  const setDraft = (next: typeof defaults) => {
    setApplied(next);
    setPage(1);
  };

  const data = useLaporan<any[]>(4, applied);
  const rows = data ?? [];

  if (!data) return null; // menunggu hasil query

  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <ReportLayout
      title="Fasilitas & FnB Paling Sering Disewa"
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
            <label htmlFor="r4-fas" className={FILTER_LABEL_CLASS}>Fasilitas &amp; FnB</label>
            <select
              id="r4-fas"
              value={draft.fasilitasId}
              onChange={(e) => setDraft({ ...draft, fasilitasId: e.target.value })}
              className={FILTER_INPUT_CLASS}
            >
              <option value="semua">Semua Fasilitas &amp; FnB</option>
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
      onReset={() => setDraft(defaults)}
      isEmpty={rows.length === 0}
      totalRows={rows.length}
      pageSize={PAGE_SIZE}
      currentPage={page}
      onPageChange={setPage}
      chart={
        <div>
          <h2 className="text-sm font-semibold text-slate-800 mb-3">
            Total Kuantitas per Fasilitas &amp; FnB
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
              <th className="px-4 py-3 whitespace-nowrap">Fasilitas &amp; FnB</th>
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

  const [applied, setApplied] = useState(defaults);
  const [page, setPage] = useState(1);
  const draft = applied;
  // Filter langsung diterapkan begitu diubah, kembali ke halaman 1
  const setDraft = (next: typeof defaults) => {
    setApplied(next);
    setPage(1);
  };

  const data = useLaporan<any[]>(5, applied);
  const rows = data ?? [];

  if (!data) return null; // menunggu hasil query

  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <ReportLayout
      title="Jam Tersibuk"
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
      onReset={() => setDraft(defaults)}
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
