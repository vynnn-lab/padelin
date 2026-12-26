import { FormEvent, useMemo, useState } from 'react';
import { ActiveStatus, Promo, PromoType } from '../../types';
import { addDaysISO, formatDateID, formatRupiah, getTodayISO } from '../../utils/format';
import { Pagination } from '../ui/Pagination';
import { Modal } from '../ui/Modal';
import { CrudHeader } from './CrudHeader';

interface PromoPageProps {
  promos: Promo[];
  onSave: (promo: Promo, isEdit: boolean) => void;
}

const PAGE_SIZE = 10;

export function PromoPage({ promos, onSave }: PromoPageProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kode, setKode] = useState('');
  const [jenis, setJenis] = useState<PromoType>('nominal');
  const [potongan, setPotongan] = useState('25000');
  const [tanggalMulai, setTanggalMulai] = useState(getTodayISO());
  const [tanggalSelesai, setTanggalSelesai] = useState(addDaysISO(getTodayISO(), 30));
  const [status, setStatus] = useState<ActiveStatus>('aktif');
  const [formError, setFormError] = useState('');


  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return promos;
    return promos.filter(
      (p) =>
        p.kode.toLowerCase().includes(q) ||
        p.jenis.toLowerCase().includes(q) ||
        p.status.includes(q) ||
        p.id.toLowerCase().includes(q)
    );
  }, [promos, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  // Yang nonaktif ditaruh paling bawah
  const sorted = [...filtered].sort(
    (a, b) => Number(a.status === 'nonaktif') - Number(b.status === 'nonaktif')
  );
  const pageRows = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openAdd = () => {
    const today = getTodayISO();
    setEditingId(null);
    setKode('');
    setJenis('nominal');
    setPotongan('25000');
    setTanggalMulai(today);
    setTanggalSelesai(addDaysISO(today, 30));
    setStatus('aktif');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (promo: Promo) => {
    setEditingId(promo.id);
    setKode(promo.kode);
    setJenis(promo.jenis);
    setPotongan(String(promo.potongan));
    setTanggalMulai(promo.tanggalMulai);
    setTanggalSelesai(promo.tanggalSelesai);
    setStatus(promo.status);
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedKode = kode.trim().toUpperCase();
    const numericVal = Number(potongan);
    if (!cleanedKode) {
      setFormError('Kode promo wajib diisi.');
      return;
    }
    const duplicate = promos.some(
      (p) => p.kode.toUpperCase() === cleanedKode && p.id !== editingId
    );
    if (duplicate) {
      setFormError('Kode promo sudah digunakan.');
      return;
    }
    if (!Number.isFinite(numericVal) || numericVal <= 0) {
      setFormError('Nilai potongan harus lebih dari 0.');
      return;
    }
    if (jenis === 'persen' && numericVal > 100) {
      setFormError('Potongan persen maksimal 100%.');
      return;
    }
    if (!tanggalMulai || !tanggalSelesai || tanggalSelesai < tanggalMulai) {
      setFormError('Tanggal selesai harus sama atau setelah tanggal mulai.');
      return;
    }

    const nextId =
      editingId ??
      `PRM-${String(
        promos.reduce((max, p) => Math.max(max, parseInt(p.id.split('-')[1] || '0', 10)), 0) + 1
      ).padStart(2, '0')}`;

    onSave(
      {
        id: nextId,
        kode: cleanedKode,
        jenis,
        potongan: Math.round(numericVal),
        tanggalMulai,
        tanggalSelesai,
        status,
      },
      Boolean(editingId)
    );
    setModalOpen(false);
  };

  return (
    <div>
      <CrudHeader
        title="Kelola Promo"
        searchQuery={search}
        searchPlaceholder="Cari kode promo..."
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        onAdd={openAdd}
      />

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Kode Promo</th>
                <th className="px-4 py-3 whitespace-nowrap">Jenis</th>
                <th className="px-4 py-3 whitespace-nowrap text-right">Potongan</th>
                <th className="px-4 py-3 whitespace-nowrap">Tanggal Mulai</th>
                <th className="px-4 py-3 whitespace-nowrap">Tanggal Selesai</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                <th className="px-4 py-3 whitespace-nowrap text-right w-36">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    Tidak ada data promo yang sesuai.
                  </td>
                </tr>
              ) : (
                pageRows.map((promo, idx) => (
                  <tr
                    key={promo.id}
                    className={`${idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'} hover:bg-padel-50/40 transition-colors`}
                  >
                    <td className="px-4 py-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                      {promo.kode}
                    </td>
                    <td className="px-4 py-3 text-slate-700 capitalize whitespace-nowrap">
                      {promo.jenis}
                    </td>
                    <td className="px-4 py-3 text-slate-900 text-right font-mono tabular-nums whitespace-nowrap">
                      {promo.jenis === 'persen'
                        ? `${promo.potongan}%`
                        : formatRupiah(promo.potongan)}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatDateID(promo.tanggalMulai)}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatDateID(promo.tanggalSelesai)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={
                          promo.status === 'aktif'
                            ? 'text-emerald-700 font-medium'
                            : 'text-slate-500 font-medium'
                        }
                      >
                        {promo.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() => openEdit(promo)}
                        className="text-xs font-semibold text-padel-700 hover:text-padel-900 hover:underline"
                      >
                        Ubah
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onSave({ ...promo, status: promo.status === 'aktif' ? 'nonaktif' : 'aktif' }, true)
                        }
                        className={`text-xs font-semibold hover:underline ${promo.status === 'aktif' ? 'text-rose-600' : 'text-emerald-700'}`}
                      >
                        {promo.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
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
        title={editingId ? 'Ubah Promo' : 'Tambah Promo'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="promo-kode" className="block text-sm font-medium text-slate-700 mb-1">
              Kode Promo
            </label>
            <input
              id="promo-kode"
              type="text"
              value={kode}
              onChange={(e) => setKode(e.target.value.toUpperCase())}
              placeholder="Contoh: HEMAT50K"
              className="w-full h-9 px-3 text-sm font-mono uppercase border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="promo-jenis"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Jenis Potongan
              </label>
              <select
                id="promo-jenis"
                value={jenis}
                onChange={(e) => setJenis(e.target.value as PromoType)}
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
              >
                <option value="nominal">Nominal (Rp)</option>
                <option value="persen">Persen (%)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="promo-potongan"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                {jenis === 'persen' ? 'Potongan (%)' : 'Potongan (Rp)'}
              </label>
              <input
                id="promo-potongan"
                type="number"
                min="1"
                max={jenis === 'persen' ? 100 : undefined}
                value={potongan}
                onChange={(e) => setPotongan(e.target.value)}
                className="w-full h-9 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="promo-mulai"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Tanggal Mulai
              </label>
              <input
                id="promo-mulai"
                type="date"
                value={tanggalMulai}
                onChange={(e) => setTanggalMulai(e.target.value)}
                className="w-full h-9 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
              />
            </div>

            <div>
              <label
                htmlFor="promo-selesai"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Tanggal Selesai
              </label>
              <input
                id="promo-selesai"
                type="date"
                value={tanggalSelesai}
                onChange={(e) => setTanggalSelesai(e.target.value)}
                className="w-full h-9 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
              />
            </div>
          </div>

          <div>
            <label htmlFor="promo-status" className="block text-sm font-medium text-slate-700 mb-1">
              Status
            </label>
            <select
              id="promo-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ActiveStatus)}
              className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
            >
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </div>

          {formError && <p className="text-sm text-rose-600">{formError}</p>}

          <div className="pt-2 flex items-center justify-end gap-2.5">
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
              Simpan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
