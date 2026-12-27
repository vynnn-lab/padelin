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
import { Booking, Court, Customer, Promo } from '../../types';
import {
  formatDateID,
  formatNumberID,
  formatRupiah,
  getDefaultSixMonthRange,
  getTodayISO,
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
  promos: Promo[];
}

/* ===========================
 * LAPORAN 6: Tingkat Pembatalan dan Ketidakhadiran per Lapangan
 * (Hanya status selesai, batal, dan tidak hadir)
 * =========================== */
export function Report6BatalNoShow({ bookings, courts }: CommonProps) {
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

  const data = useLaporan<any[]>(6, applied);
  const rows = data ?? [];

  if (!data) return null; // menunggu hasil query

  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <ReportLayout
      title="Tingkat Pembatalan dan Ketidakhadiran per Lapangan"
      description="Menampilkan persentase pembatalan dan ketidakhadiran per lapangan dari booking yang sudah berakhir (selesai, batal, dan tidak hadir). Booking berstatus dipesan tidak dihitung karena belum terjadi."
      filters={
        <>
          <div>
            <label htmlFor="r6-start" className={FILTER_LABEL_CLASS}>Dari Tanggal</label>
            <input
              id="r6-start"
              type="date"
              value={draft.startDate}
              onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
              className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="r6-end" className={FILTER_LABEL_CLASS}>Sampai Tanggal</label>
            <input
              id="r6-end"
              type="date"
              value={draft.endDate}
              onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
              className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="r6-kat" className={FILTER_LABEL_CLASS}>Kategori Lapangan</label>
            <select
              id="r6-kat"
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
            Perbandingan % Batal dan % Tidak Hadir
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 8, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="lapangan" tick={{ fontSize: 12, fill: '#334155' }} />
                <YAxis tickFormatter={(v) => `${v}%`} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(value, name) => [`${formatNumberID(Number(value), 1)}%`, String(name)]}
                  contentStyle={{ borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="persenBatal" name="% Batal" fill="#be123c" radius={[4, 4, 0, 0]} maxBarSize={36} />
                <Bar dataKey="persenNoShow" name="% Tidak Hadir" fill="#d97706" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      }
      table={
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3 whitespace-nowrap">Lapangan</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Total Booking</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Batal</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Tidak Hadir</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">% Batal</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">% Tidak Hadir</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.map((row, idx) => (
              <tr key={row.id} className={idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                <td className="px-4 py-3 font-medium text-slate-900">{row.lapangan}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">{row.totalBooking}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-rose-700">{row.batal}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-700">{row.noShow}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-rose-700 font-medium">
                  {formatNumberID(row.persenBatal, 1)}%
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-700 font-medium">
                  {formatNumberID(row.persenNoShow, 1)}%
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
 * LAPORAN 7: Pelanggan Tidak Aktif (Tabel saja)
 * =========================== */
export function Report7PelangganTidakAktif({ onViewCustomer }: CommonProps & { onViewCustomer: (id: string) => void }) {
  const defaults = {
    hariTidakAktif: '60',
  };

  const [applied, setApplied] = useState(defaults);
  const [page, setPage] = useState(1);
  const draft = applied;
  // Filter langsung diterapkan begitu diubah, kembali ke halaman 1
  const setDraft = (next: typeof defaults) => {
    setApplied(next);
    setPage(1);
  };

  const todayISO = useMemo(() => getTodayISO(), []);

  const data = useLaporan<any[]>(7, { ...applied, today: todayISO });
  const rows = data ?? [];

  if (!data) return null; // menunggu hasil query

  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <ReportLayout
      title="Pelanggan Tidak Aktif"
      description="Menampilkan daftar pelanggan yang belum melakukan booking selama minimal N hari terakhir; baris ditandai warna merah lembut jika melebihi 60 hari."
      filters={
        <>
          <div>
            <label htmlFor="r7-hari" className={FILTER_LABEL_CLASS}>Tidak Booking Selama (Hari)</label>
            <input
              id="r7-hari"
              type="number"
              min="0"
              value={draft.hariTidakAktif}
              onChange={(e) => setDraft({ ...draft, hariTidakAktif: e.target.value })}
              className={`${FILTER_INPUT_CLASS} w-32 font-mono tabular-nums`}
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
      table={
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3 whitespace-nowrap">Pelanggan</th>
              <th className="px-4 py-3 whitespace-nowrap">Telepon</th>
              <th className="px-4 py-3 whitespace-nowrap">Booking Terakhir</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Hari Sejak Booking Terakhir</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.map((row, idx) => {
              const isOver60 = row.hariSejak > 60;
              return (
                <tr
                  key={row.id}
                  className={
                    isOver60
                      ? 'bg-rose-50/70'
                      : idx % 2 === 1
                      ? 'bg-slate-50/60'
                      : 'bg-white'
                  }
                >
                  <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                    {row.pelanggan}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {row.telepon}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {row.bookingTerakhir ? formatDateID(row.bookingTerakhir) : 'Belum pernah'}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap ${
                      isOver60 ? 'text-rose-700 font-semibold' : 'text-slate-900'
                    }`}
                  >
                    {row.hariSejak} hari{isOver60 ? ' (> 60 hari)' : ''}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onViewCustomer(`PLG-${String(row.id).padStart(3, '0')}`)}
                      className="text-xs font-semibold text-padel-700 hover:text-padel-900 hover:underline"
                    >
                      Lihat Detail
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      }
    />
  );
}

/* ===========================
 * LAPORAN 8: Pelanggan dengan Total Belanja di Atas Rata-rata
 * =========================== */
export function Report8BelanjaDiatasRata({ bookings, customers }: CommonProps) {
  const defaultRange = useMemo(() => getDefaultSixMonthRange(), []);
  const defaults = {
    startDate: defaultRange.startDate,
    endDate: defaultRange.endDate,
  };

  const [applied, setApplied] = useState(defaults);
  const [page, setPage] = useState(1);
  const draft = applied;
  // Filter langsung diterapkan begitu diubah, kembali ke halaman 1
  const setDraft = (next: typeof defaults) => {
    setApplied(next);
    setPage(1);
  };

  const data = useLaporan<{ rows: any[]; avgSpend: number }>(8, applied);
  const { rows, avgSpend } = data ?? { rows: [], avgSpend: 0 };

  if (!data) return null; // menunggu hasil query

  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <ReportLayout
      title="Pelanggan dengan Total Belanja di Atas Rata-rata"
      description="Menampilkan pelanggan yang memiliki total belanja booking berstatus selesai melebihi rata-rata seluruh pelanggan pada periode terpilih."
      filters={
        <>
          <div>
            <label htmlFor="r8-start" className={FILTER_LABEL_CLASS}>Dari Tanggal</label>
            <input
              id="r8-start"
              type="date"
              value={draft.startDate}
              onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
              className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="r8-end" className={FILTER_LABEL_CLASS}>Sampai Tanggal</label>
            <input
              id="r8-end"
              type="date"
              value={draft.endDate}
              onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
              className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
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
      aboveTable={
        <div className="bg-white border border-slate-200 rounded-lg px-5 py-4 max-w-xs">
          <p className="text-xs font-medium text-slate-600">Rata-rata total belanja</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-padel-800">
            {formatRupiah(avgSpend)}
          </p>
        </div>
      }
      table={
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3 whitespace-nowrap">Pelanggan</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Jumlah Booking</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Total Belanja</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Rata-rata Semua Pelanggan</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Selisih</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.map((row, idx) => (
              <tr key={row.id} className={idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">{row.pelanggan}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                  {row.jumlahBooking}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                  {formatRupiah(row.totalBelanja)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                  {formatRupiah(row.rataRata)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                  +{formatRupiah(row.selisih)}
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
 * LAPORAN 9: Efektivitas Promo
 * (Promo yang tidak pernah dipakai tetap tampil dengan nilai 0)
 * =========================== */
export function Report9EfektivitasPromo({ bookings, promos }: CommonProps) {
  const defaultRange = useMemo(() => getDefaultSixMonthRange(), []);
  const defaults = {
    startDate: defaultRange.startDate,
    endDate: defaultRange.endDate,
    promoId: 'semua',
  };

  const [applied, setApplied] = useState(defaults);
  const [page, setPage] = useState(1);
  const draft = applied;
  // Filter langsung diterapkan begitu diubah, kembali ke halaman 1
  const setDraft = (next: typeof defaults) => {
    setApplied(next);
    setPage(1);
  };

  const data = useLaporan<any[]>(9, applied);
  const rows = data ?? [];

  if (!data) return null; // menunggu hasil query

  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <ReportLayout
      title="Efektivitas Promo"
      description="Menampilkan jumlah pemakaian, total potongan, dan omzet setiap promo dari booking selesai; promo yang belum pernah dipakai tetap ditampilkan bernilai 0."
      filters={
        <>
          <div>
            <label htmlFor="r9-start" className={FILTER_LABEL_CLASS}>Dari Tanggal</label>
            <input
              id="r9-start"
              type="date"
              value={draft.startDate}
              onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
              className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="r9-end" className={FILTER_LABEL_CLASS}>Sampai Tanggal</label>
            <input
              id="r9-end"
              type="date"
              value={draft.endDate}
              onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
              className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="r9-promo" className={FILTER_LABEL_CLASS}>Promo</label>
            <select
              id="r9-promo"
              value={draft.promoId}
              onChange={(e) => setDraft({ ...draft, promoId: e.target.value })}
              className={FILTER_INPUT_CLASS}
            >
              <option value="semua">Semua Promo</option>
              {promos.map((p) => (
                <option key={p.id} value={p.id}>{p.kode}</option>
              ))}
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
            Jumlah Pemakaian per Kode Promo
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 8, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="kodePromo" tick={{ fontSize: 12, fill: '#334155' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(value) => [`${value} kali`, 'Jumlah Pemakaian']}
                  contentStyle={{ borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="jumlahPemakaian" name="Jumlah Pemakaian" fill="#0f5132" radius={[4, 4, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      }
      table={
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3 whitespace-nowrap">Kode Promo</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Jumlah Pemakaian</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Total Potongan</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Omzet</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.map((row, idx) => (
              <tr key={row.id} className={idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                <td className="px-4 py-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                  {row.kodePromo}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                  {row.jumlahPemakaian}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-rose-700 whitespace-nowrap">
                  {formatRupiah(row.totalPotongan)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                  {formatRupiah(row.omzet)}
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
 * LAPORAN 10: Perbandingan Hari Kerja vs Akhir Pekan per Lapangan
 * =========================== */
export function Report10HariKerjaVsAkhirPekan({ bookings, courts }: CommonProps) {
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

  const data = useLaporan<any[]>(10, applied);
  const rows = data ?? [];

  if (!data) return null; // menunggu hasil query

  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <ReportLayout
      title="Perbandingan Hari Kerja vs Akhir Pekan per Lapangan"
      description="Membandingkan jumlah booking, rata-rata booking per hari, dan pendapatan antara akhir pekan (Sabtu–Minggu) dan hari kerja (Senin–Jumat) untuk booking berstatus selesai."
      filters={
        <>
          <div>
            <label htmlFor="r10-start" className={FILTER_LABEL_CLASS}>Dari Tanggal</label>
            <input
              id="r10-start"
              type="date"
              value={draft.startDate}
              onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
              className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="r10-end" className={FILTER_LABEL_CLASS}>Sampai Tanggal</label>
            <input
              id="r10-end"
              type="date"
              value={draft.endDate}
              onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
              className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="r10-kat" className={FILTER_LABEL_CLASS}>Kategori Lapangan</label>
            <select
              id="r10-kat"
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
            Rata-rata Booking per Hari (Akhir Pekan vs Hari Kerja)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 8, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="lapangan" tick={{ fontSize: 12, fill: '#334155' }} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(value, name) => [
                    `${formatNumberID(Number(value), 2)} booking/hari`,
                    String(name),
                  ]}
                  contentStyle={{ borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="rataAkhirPekan" name="Akhir Pekan" fill="#0f5132" radius={[4, 4, 0, 0]} maxBarSize={36} />
                <Bar dataKey="rataHariKerja" name="Hari Kerja" fill="#64748b" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      }
      table={
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3 whitespace-nowrap">Lapangan</th>
              <th className="px-4 py-3 whitespace-nowrap">Kategori</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Booking Akhir Pekan</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Booking Hari Kerja</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Rata-rata / Hari (Akhir Pekan)</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Rata-rata / Hari (Hari Kerja)</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Pendapatan Akhir Pekan</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Pendapatan Hari Kerja</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.map((row, idx) => (
              <tr key={row.id} className={idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">{row.lapangan}</td>
                <td className="px-4 py-3 capitalize text-slate-700 whitespace-nowrap">{row.kategori}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                  {row.bookingAkhirPekan}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                  {row.bookingHariKerja}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-padel-800 font-medium whitespace-nowrap">
                  {formatNumberID(row.rataAkhirPekan, 2)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                  {formatNumberID(row.rataHariKerja, 2)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                  {formatRupiah(row.pendapatanAkhirPekan)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                  {formatRupiah(row.pendapatanHariKerja)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    />
  );
}
