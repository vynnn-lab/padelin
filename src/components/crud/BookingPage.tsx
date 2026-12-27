import { FormEvent, useEffect, useMemo, useState } from 'react';
import type { SlotBooking } from '../DashboardSchedule';
import { Plus, Trash2, AlertCircle } from 'lucide-react';
import {
  Booking,
  BookingAddon,
  BookingStatus,
  Court,
  Customer,
  Facility,
  PaymentMethod,
  Promo,
} from '../../types';
import {
  calculateBookingTotals,
  formatDateID,
  formatNumberID,
  formatRupiah,
  formatTime,
  getTodayISO,
  statusLabelBooking,
  statusTextClassBooking,
  timeToMinutes,
} from '../../utils/format';
import { Pagination } from '../ui/Pagination';
import { Modal } from '../ui/Modal';
import { CrudHeader } from './CrudHeader';
import { FILTER_INPUT_CLASS, FILTER_LABEL_CLASS } from '../reports/ReportLayout';

interface BookingPageProps {
  bookings: Booking[];
  courts: Court[];
  customers: Customer[];
  promos: Promo[];
  facilities: Facility[];
  onSave: (booking: Booking, isEdit: boolean) => void;
  slot: SlotBooking | null;
  onSlotUsed: () => void;
  editId: string | null;
  onEditOpened: () => void;
}

const PAGE_SIZE = 10;

interface DraftAddon {
  key: number;
  fasilitasId: string;
  qty: string;
}

export function BookingPage({
  bookings,
  courts,
  customers,
  promos,
  facilities,
  onSave,
  slot,
  onSlotUsed,
  editId,
  onEditOpened,
}: BookingPageProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const emptyFilter = { dari: '', sampai: '', status: 'semua', lapangan: 'semua' };
  const [filter, setFilter] = useState(emptyFilter);
  const [pendingCancel, setPendingCancel] = useState<Booking | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pelangganId, setPelangganId] = useState('');
  const [lapanganId, setLapanganId] = useState('');
  const [tanggal, setTanggal] = useState(getTodayISO());
  const [jamMulai, setJamMulai] = useState('17:00');
  const [jamSelesai, setJamSelesai] = useState('18:00');
  const [promoId, setPromoId] = useState('');
  const [metodeBayar, setMetodeBayar] = useState<PaymentMethod>('QRIS');
  const [status, setStatus] = useState<BookingStatus>('dipesan');
  const [draftAddons, setDraftAddons] = useState<DraftAddon[]>([]);
  const [addonKeySeq, setAddonKeySeq] = useState(1);
  const [formError, setFormError] = useState('');


  const courtMap = useMemo(() => new Map(courts.map((c) => [c.id, c])), [courts]);
  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const promoMap = useMemo(() => new Map(promos.map((p) => [p.id, p])), [promos]);
  const facilityMap = useMemo(() => new Map(facilities.map((f) => [f.id, f])), [facilities]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (filter.dari && b.tanggal < filter.dari) return false;
      if (filter.sampai && b.tanggal > filter.sampai) return false;
      if (filter.status !== 'semua' && b.status !== filter.status) return false;
      if (filter.lapangan !== 'semua' && b.lapanganId !== filter.lapangan) return false;
      if (!q) return true;
      const cust = customerMap.get(b.pelangganId)?.nama.toLowerCase() ?? '';
      const court = courtMap.get(b.lapanganId)?.nama.toLowerCase() ?? '';
      const tgl = formatDateID(b.tanggal);
      return (
        b.id.toLowerCase().includes(q) ||
        cust.includes(q) ||
        court.includes(q) ||
        b.status.toLowerCase().includes(q) ||
        tgl.includes(q)
      );
    });
  }, [bookings, search, filter, customerMap, courtMap]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const changeFilter = (next: typeof emptyFilter) => {
    setFilter(next);
    setPage(1);
  };

  const openAdd = () => {
    const activeCourt = courts.find((c) => c.status === 'aktif') || courts[0];
    setEditingId(null);
    setPelangganId(customers.find((c) => c.status === 'aktif')?.id ?? '');
    setLapanganId(activeCourt?.id ?? '');
    setTanggal(getTodayISO());
    setJamMulai('17:00');
    setJamSelesai('18:00');
    setPromoId('');
    setMetodeBayar('QRIS');
    setStatus('dipesan');
    setDraftAddons([]);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (booking: Booking) => {
    setEditingId(booking.id);
    setPelangganId(booking.pelangganId);
    setLapanganId(booking.lapanganId);
    setTanggal(booking.tanggal);
    setJamMulai(booking.jamMulai);
    setJamSelesai(booking.jamSelesai);
    setPromoId(booking.promoId ?? '');
    setMetodeBayar(booking.metodeBayar);
    setStatus(booking.status);
    let seq = addonKeySeq;
    const mapped = booking.fasilitasTambahan.map((a) => {
      seq += 1;
      return {
        key: seq,
        fasilitasId: a.fasilitasId,
        qty: String(a.qty),
      };
    });
    setAddonKeySeq(seq);
    setDraftAddons(mapped);
    setFormError('');
    setModalOpen(true);
  };

  // Datang dari kalender dashboard: buka form dengan jadwal terisi
  useEffect(() => {
    if (!slot) return;
    openAdd();
    setLapanganId(slot.lapanganId);
    setTanggal(slot.tanggal);
    setJamMulai(slot.jamMulai);
    setJamSelesai(`${String(Number(slot.jamMulai.slice(0, 2)) + 1).padStart(2, '0')}:00`);
    onSlotUsed();
  }, [slot]);

  // Datang dari tombol Ubah di detail booking (dashboard)
  useEffect(() => {
    const booking = bookings.find((b) => b.id === editId);
    if (!booking) return;
    openEdit(booking);
    onEditOpened();
  }, [editId]);

  const addAddonRow = () => {
    const activeFacility = facilities.find((f) => f.status === 'aktif') || facilities[0];
    if (!activeFacility) return;
    const nextKey = addonKeySeq + 1;
    setAddonKeySeq(nextKey);
    setDraftAddons((prev) => [
      ...prev,
      { key: nextKey, fasilitasId: activeFacility.id, qty: '1' },
    ]);
  };

  const updateAddonRow = (key: number, field: 'fasilitasId' | 'qty', value: string) => {
    setDraftAddons((prev) =>
      prev.map((row) => (row.key === key ? { ...row, [field]: value } : row))
    );
  };

  const removeAddonRow = (key: number) => {
    setDraftAddons((prev) => prev.filter((row) => row.key !== key));
  };

  // Compute live master-detail summary
  const editing = bookings.find((b) => b.id === editingId);
  const baseCourt = courtMap.get(lapanganId);
  const selectedCourt = useMemo(
    () =>
      baseCourt && editing?.lapanganId === baseCourt.id
        ? { ...baseCourt, hargaPerJam: editing.hargaPerJamSnapshot }
        : baseCourt,
    [baseCourt, editing]
  );
  const selectedPromo = promoId ? promoMap.get(promoId) ?? null : null;

  const resolvedAddons: BookingAddon[] = useMemo(() => {
    return draftAddons
      .map((row) => {
        const fac = facilityMap.get(row.fasilitasId);
        const qty = Math.max(0, Math.floor(Number(row.qty) || 0));
        if (!fac || qty <= 0) return null;
        return {
          fasilitasId: fac.id,
          qty,
          hargaSatuan:
            editing?.fasilitasTambahan.find((a) => a.fasilitasId === fac.id)?.hargaSatuan ??
            fac.harga,
        };
      })
      .filter((x): x is BookingAddon => x !== null);
  }, [draftAddons, facilityMap, editing]);

  const liveTotals = useMemo(() => {
    return calculateBookingTotals(
      selectedCourt?.hargaPerJam ?? 0,
      jamMulai,
      jamSelesai,
      resolvedAddons,
      selectedPromo
    );
  }, [selectedCourt, jamMulai, jamSelesai, resolvedAddons, selectedPromo]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!pelangganId) {
      setFormError('Silakan pilih pelanggan.');
      return;
    }
    if (!lapanganId || !selectedCourt) {
      setFormError('Silakan pilih lapangan.');
      return;
    }
    if (!tanggal) {
      setFormError('Tanggal booking wajib diisi.');
      return;
    }
    if (!jamMulai || !jamSelesai) {
      setFormError('Jam mulai dan jam selesai wajib diisi.');
      return;
    }
    const startMin = timeToMinutes(jamMulai);
    const endMin = timeToMinutes(jamSelesai);
    if (startMin % 60 !== 0 || endMin % 60 !== 0) {
      setFormError('Booking hanya bisa per jam.');
      return;
    }
    if (endMin <= startMin) {
      setFormError('Jam selesai harus lebih besar dari jam mulai.');
      return;
    }

    if (endMin - startMin < 60) {
      setFormError('Durasi booking minimal 1 jam.');
      return;
    }

    // Check jadwal bentrok pada lapangan & tanggal yang sama
    // Booking berstatus batal/no-show tidak menghalangi slot baru
    if (status === 'dipesan' || status === 'selesai') {
      const conflict = bookings.find((b) => {
        if (b.id === editingId) return false;
        if (b.lapanganId !== lapanganId || b.tanggal !== tanggal) return false;
        if (b.status === 'batal' || b.status === 'no-show') return false;
        const bStart = timeToMinutes(b.jamMulai);
        const bEnd = timeToMinutes(b.jamSelesai);
        return startMin < bEnd && endMin > bStart;
      });
      if (conflict) {
        setFormError(
          `Jadwal bentrok dengan booking ${conflict.id} (${formatTime(conflict.jamMulai)}–${formatTime(conflict.jamSelesai)}) di ${selectedCourt.nama}.`
        );
        return;
      }
    }

    // Validate addon rows
    for (const row of draftAddons) {
      const qtyNum = Number(row.qty);
      if (!row.fasilitasId || !Number.isFinite(qtyNum) || qtyNum < 1) {
        setFormError('Jumlah (qty) setiap fasilitas tambahan minimal 1.');
        return;
      }
    }

    // Combine duplicate fasilitas rows into clean line items
    const mergedMap = new Map<string, BookingAddon>();
    for (const item of resolvedAddons) {
      const prev = mergedMap.get(item.fasilitasId);
      if (prev) {
        mergedMap.set(item.fasilitasId, { ...prev, qty: prev.qty + item.qty });
      } else {
        mergedMap.set(item.fasilitasId, { ...item });
      }
    }
    const finalAddons = Array.from(mergedMap.values());

    // Stok FnB yang sudah dipotong booking ini ikut dihitung tersedia
    const tersedia = (id: string) =>
      (facilityMap.get(id)?.stok ?? 0) +
      (editing?.fasilitasTambahan.find((a) => a.fasilitasId === id && a.potongStok)?.qty ?? 0);
    const overStock =
      (status === 'dipesan' || status === 'selesai') &&
      finalAddons.find((a) => a.qty > tersedia(a.fasilitasId));
    if (overStock) {
      setFormError(`Stok ${facilityMap.get(overStock.fasilitasId)?.nama} hanya ${tersedia(overStock.fasilitasId)}.`);
      return;
    }

    const nextId =
      editingId ??
      `BKG-${String(
        bookings.reduce((max, b) => Math.max(max, parseInt(b.id.split('-')[1] || '0', 10)), 0) + 1
      ).padStart(4, '0')}`;

    const finalTotals = calculateBookingTotals(
      selectedCourt.hargaPerJam,
      jamMulai,
      jamSelesai,
      finalAddons,
      selectedPromo
    );

    const booking: Booking = {
        id: nextId,
        pelangganId,
        lapanganId,
        tanggal,
        jamMulai,
        jamSelesai,
        promoId: promoId || null,
        metodeBayar,
        status,
        fasilitasTambahan: finalAddons,
        hargaPerJamSnapshot: selectedCourt.hargaPerJam,
        subtotalLapangan: finalTotals.subtotalLapangan,
        subtotalFasilitas: finalTotals.subtotalFasilitas,
        potonganPromo: finalTotals.potonganPromo,
        totalHarga: finalTotals.totalHarga,
    };

    // Membatalkan booking harus dikonfirmasi dulu
    if (status === 'batal' && editing?.status !== 'batal') {
      setPendingCancel(booking);
      return;
    }
    save(booking);
  };

  const save = (booking: Booking) => {
    onSave(booking, Boolean(editingId));
    setPendingCancel(null);
    setModalOpen(false);
  };

  return (
    <div>
      <CrudHeader
        title="Kelola Booking"
        searchQuery={search}
        searchPlaceholder="Cari ID, pelanggan, lapangan..."
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        onAdd={openAdd}
        addLabel="Tambah Booking"
      />

      <div className="mb-4 bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="flt-dari" className={FILTER_LABEL_CLASS}>Dari Tanggal</label>
          <input
            id="flt-dari"
            type="date"
            value={filter.dari}
            onChange={(e) => changeFilter({ ...filter, dari: e.target.value })}
            className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
          />
        </div>
        <div>
          <label htmlFor="flt-sampai" className={FILTER_LABEL_CLASS}>Sampai Tanggal</label>
          <input
            id="flt-sampai"
            type="date"
            value={filter.sampai}
            onChange={(e) => changeFilter({ ...filter, sampai: e.target.value })}
            className={`${FILTER_INPUT_CLASS} font-mono tabular-nums`}
          />
        </div>
        <div>
          <label htmlFor="flt-status" className={FILTER_LABEL_CLASS}>Status Booking</label>
          <select
            id="flt-status"
            value={filter.status}
            onChange={(e) => changeFilter({ ...filter, status: e.target.value })}
            className={FILTER_INPUT_CLASS}
          >
            <option value="semua">Semua Status</option>
            <option value="dipesan">Dipesan</option>
            <option value="selesai">Selesai</option>
            <option value="batal">Batal</option>
            <option value="no-show">Tidak Hadir</option>
          </select>
        </div>
        <div>
          <label htmlFor="flt-lapangan" className={FILTER_LABEL_CLASS}>Lapangan</label>
          <select
            id="flt-lapangan"
            value={filter.lapangan}
            onChange={(e) => changeFilter({ ...filter, lapangan: e.target.value })}
            className={FILTER_INPUT_CLASS}
          >
            <option value="semua">Semua Lapangan</option>
            {courts.map((c) => (
              <option key={c.id} value={c.id}>{c.nama}</option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => changeFilter(emptyFilter)}
          className="ml-auto h-9 px-3.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
        >
          Reset
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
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
                <th className="px-4 py-3 whitespace-nowrap text-right w-32">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    Tidak ada data booking yang sesuai.
                  </td>
                </tr>
              ) : (
                pageRows.map((booking, idx) => (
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
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900 font-medium whitespace-nowrap">
                      {formatRupiah(booking.totalHarga)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-3">
                      {booking.status === 'dipesan' ? (
                        <button
                          type="button"
                          onClick={() => openEdit(booking)}
                          className="text-xs font-semibold text-padel-700 hover:text-padel-900 hover:underline"
                        >
                          Ubah
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          currentPage={safePage}
          onPageChange={setPage}
        />
      </div>

      <Modal
        open={modalOpen}
        title={editingId ? `Ubah Booking (${editingId})` : 'Tambah Booking Baru'}
        onClose={() => {
          if (!pendingCancel) setModalOpen(false);
        }}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Bagian A: Data Utama Booking */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-slate-500 pb-1.5 border-b border-slate-100">
              Informasi Booking
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="bkg-pelanggan"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Pelanggan
                </label>
                <select
                  id="bkg-pelanggan"
                  value={pelangganId}
                  onChange={(e) => setPelangganId(e.target.value)}
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
                >
                  {customers.map((c) => (
                    <option
                      key={c.id}
                      value={c.id}
                      disabled={c.status !== 'aktif' && c.id !== pelangganId}
                    >
                      {c.nama}
                      {c.status !== 'aktif' ? ' [Nonaktif]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="bkg-lapangan"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Lapangan
                </label>
                <select
                  id="bkg-lapangan"
                  value={lapanganId}
                  onChange={(e) => setLapanganId(e.target.value)}
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
                >
                  {courts.map((c) => (
                    <option
                      key={c.id}
                      value={c.id}
                      disabled={c.status !== 'aktif' && c.id !== lapanganId}
                    >
                      {c.nama} ({c.kategori}) — {formatRupiah(c.hargaPerJam)}/jam
                      {c.status !== 'aktif' ? ' [Nonaktif]' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="bkg-tanggal"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Tanggal
                </label>
                <input
                  id="bkg-tanggal"
                  type="date"
                  value={tanggal}
                  onChange={(e) => {
                    setTanggal(e.target.value);
                    if (formError) setFormError('');
                  }}
                  className="w-full h-9 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
                />
              </div>

              <div>
                <label
                  htmlFor="bkg-mulai"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Jam Mulai
                </label>
                <select
                  id="bkg-mulai"
                  value={jamMulai}
                  onChange={(e) => {
                    setJamMulai(e.target.value);
                    if (formError) setFormError('');
                  }}
                  className="w-full h-9 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15">
                  {Array.from({ length: 16 }, (_, i) => `${String(i + 7).padStart(2, '0')}:00`).map((jam) => (
                    <option key={jam} value={jam}>{jam}</option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="bkg-selesai"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Jam Selesai
                </label>
                <select
                  id="bkg-selesai"
                  value={jamSelesai}
                  onChange={(e) => {
                    setJamSelesai(e.target.value);
                    if (formError) setFormError('');
                  }}
                  className="w-full h-9 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15">
                  {Array.from({ length: 16 }, (_, i) => `${String(i + 8).padStart(2, '0')}:00`).map((jam) => (
                    <option key={jam} value={jam}>{jam}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="bkg-promo"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Promo (Opsional)
                </label>
                <select
                  id="bkg-promo"
                  value={promoId}
                  onChange={(e) => setPromoId(e.target.value)}
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
                >
                  <option value="">Tanpa Promo</option>
                  {promos.map((p) => (
                    <option
                      key={p.id}
                      value={p.id}
                      disabled={p.status !== 'aktif' && p.id !== promoId}
                    >
                      {p.kode} (
                      {p.jenis === 'persen' ? `${p.potongan}%` : formatRupiah(p.potongan)})
                      {p.status !== 'aktif' ? ' [Nonaktif]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="bkg-metode"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Metode Bayar
                </label>
                <select
                  id="bkg-metode"
                  value={metodeBayar}
                  onChange={(e) => setMetodeBayar(e.target.value as PaymentMethod)}
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
                >
                  <option value="tunai">Tunai</option>
                  <option value="transfer">Transfer</option>
                  <option value="QRIS">QRIS</option>
                  <option value="e-wallet">E-Wallet</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="bkg-status"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Status
                </label>
                <select
                  id="bkg-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as BookingStatus)}
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
                >
                  <option value="dipesan">Dipesan</option>
                  <option value="selesai">Selesai</option>
                  <option value="batal">Batal</option>
                  <option value="no-show">Tidak Hadir</option>
                </select>
              </div>
            </div>
          </div>

          {/* Bagian B: Fasilitas Tambahan */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
              <h3 className="text-xs font-semibold text-slate-500">Fasilitas &amp; FnB</h3>
              <button
                type="button"
                onClick={addAddonRow}
                className="inline-flex items-center gap-1 text-xs font-semibold text-padel-700 hover:text-padel-900"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Baris
              </button>
            </div>

            {draftAddons.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                Belum ada fasilitas tambahan. Klik &ldquo;Tambah Baris&rdquo; bila pelanggan menyewa perlengkapan atau membeli minuman.
              </p>
            ) : (
              <div className="space-y-2">
                {draftAddons.map((row) => {
                  const fac = facilityMap.get(row.fasilitasId);
                  const qtyNum = Math.max(0, Math.floor(Number(row.qty) || 0));
                  const rowSubtotal = (fac?.harga ?? 0) * qtyNum;
                  return (
                    <div
                      key={row.key}
                      className="flex flex-col sm:flex-row sm:items-center gap-2.5 bg-slate-50 p-2.5 rounded-md border border-slate-200"
                    >
                      <select
                        value={row.fasilitasId}
                        onChange={(e) => updateAddonRow(row.key, 'fasilitasId', e.target.value)}
                        className="flex-1 h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-padel-700"
                        aria-label="Pilih fasilitas"
                      >
                        {facilities.map((f) => (
                          <option
                            key={f.id}
                            value={f.id}
                            disabled={f.status !== 'aktif' && f.id !== row.fasilitasId}
                          >
                            {f.nama} — {formatRupiah(f.harga)}/{f.satuan} (stok {f.stok})
                            {f.status !== 'aktif' ? ' [Nonaktif]' : ''}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-2.5">
                        <input
                          type="number"
                          min="1"
                          value={row.qty}
                          onChange={(e) => updateAddonRow(row.key, 'qty', e.target.value)}
                          className="w-20 h-9 px-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-padel-700"
                          aria-label="Jumlah qty"
                        />
                        <span className="w-28 text-right text-xs font-mono tabular-nums text-slate-700 shrink-0">
                          {formatRupiah(rowSubtotal)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeAddonRow(row.key)}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                          aria-label="Hapus baris fasilitas"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bagian C: Ringkasan Otomatis */}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2 text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <span>
                Subtotal Lapangan{' '}
                {liveTotals.durasiJam > 0 && selectedCourt && (
                  <span className="text-xs text-slate-500 font-mono tabular-nums">
                    ({formatRupiah(selectedCourt.hargaPerJam)} × {formatNumberID(liveTotals.durasiJam, liveTotals.durasiJam % 1 === 0 ? 0 : 1)} jam)
                  </span>
                )}
              </span>
              <span className="font-mono tabular-nums text-slate-900">
                {formatRupiah(liveTotals.subtotalLapangan)}
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-600">
              <span>Subtotal Fasilitas &amp; FnB</span>
              <span className="font-mono tabular-nums text-slate-900">
                {formatRupiah(liveTotals.subtotalFasilitas)}
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-600">
              <span>
                Potongan Promo
                {selectedPromo ? ` (${selectedPromo.kode})` : ''}
              </span>
              <span className="font-mono tabular-nums text-emerald-700">
                {liveTotals.potonganPromo > 0 ? `-${formatRupiah(liveTotals.potonganPromo)}` : formatRupiah(0)}
              </span>
            </div>

            <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
              <span className="font-semibold text-slate-900">Total Harga (Lunas saat disimpan)</span>
              <span className="text-base font-bold font-mono tabular-nums text-padel-800">
                {formatRupiah(liveTotals.totalHarga)}
              </span>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div className="pt-1 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-padel-700 rounded-md hover:bg-padel-800"
            >
              Simpan Booking
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={pendingCancel !== null}
        title="Konfirmasi Pembatalan"
        onClose={() => setPendingCancel(null)}
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-slate-600">
          Ubah status booking <span className="font-semibold text-slate-900">{pendingCancel?.id}</span> menjadi
          Batal? Booking yang sudah batal tidak bisa diubah lagi.
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setPendingCancel(null)}
            className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50"
          >
            Kembali
          </button>
          <button
            type="button"
            onClick={() => pendingCancel && save(pendingCancel)}
            className="px-4 py-2 text-sm font-medium text-white bg-rose-600 rounded-md hover:bg-rose-700"
          >
            Ya, Batalkan
          </button>
        </div>
      </Modal>
    </div>
  );
}
