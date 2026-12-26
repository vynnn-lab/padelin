import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import { ActiveStatus, Court, CourtCategory } from '../../types';
import { formatRupiah } from '../../utils/format';
import { Pagination } from '../ui/Pagination';
import { Modal } from '../ui/Modal';
import { CourtImage } from '../ui/CourtImage';
import { CrudHeader } from './CrudHeader';

interface LapanganPageProps {
  courts: Court[];
  onSave: (court: Court, isEdit: boolean) => void;
}

const PAGE_SIZE = 10;

export function LapanganPage({ courts, onSave }: LapanganPageProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nama, setNama] = useState('');
  const [kategori, setKategori] = useState<CourtCategory>('indoor');
  const [hargaPerJam, setHargaPerJam] = useState('200000');
  const [status, setStatus] = useState<ActiveStatus>('aktif');
  const [gambar, setGambar] = useState('');
  const [formError, setFormError] = useState('');

  const [previewCourt, setPreviewCourt] = useState<Court | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return courts;
    return courts.filter(
      (c) =>
        c.nama.toLowerCase().includes(q) ||
        c.kategori.toLowerCase().includes(q) ||
        c.status.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
    );
  }, [courts, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  // Yang nonaktif ditaruh paling bawah
  const sorted = [...filtered].sort(
    (a, b) => Number(a.status === 'nonaktif') - Number(b.status === 'nonaktif')
  );
  const pageRows = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openAdd = () => {
    setEditingId(null);
    setNama('');
    setKategori('indoor');
    setHargaPerJam('200000');
    setStatus('aktif');
    setGambar('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (court: Court) => {
    setEditingId(court.id);
    setNama(court.nama);
    setKategori(court.kategori);
    setHargaPerJam(String(court.hargaPerJam));
    setStatus(court.status);
    setGambar(court.gambar ?? '');
    setFormError('');
    setModalOpen(true);
  };

  const handleImageFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('File yang dipilih harus berupa gambar.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setGambar(reader.result);
        setFormError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedNama = nama.trim();
    const numericHarga = Number(hargaPerJam);
    if (!trimmedNama) {
      setFormError('Nama lapangan wajib diisi.');
      return;
    }
    if (!Number.isFinite(numericHarga) || numericHarga <= 0) {
      setFormError('Harga per jam harus lebih dari 0.');
      return;
    }
    const nextId =
      editingId ??
      `LAP-${String(
        courts.reduce((max, c) => Math.max(max, parseInt(c.id.split('-')[1] || '0', 10)), 0) + 1
      ).padStart(2, '0')}`;

    onSave(
      {
        id: nextId,
        nama: trimmedNama,
        kategori,
        hargaPerJam: Math.round(numericHarga),
        status,
        gambar: gambar.trim() || undefined,
      },
      Boolean(editingId)
    );
    setModalOpen(false);
  };

  return (
    <div>
      <CrudHeader
        title="Kelola Lapangan"
        searchQuery={search}
        searchPlaceholder="Cari lapangan..."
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
                <th className="px-4 py-3 whitespace-nowrap w-28">Gambar</th>
                <th className="px-4 py-3 whitespace-nowrap">Nama Lapangan</th>
                <th className="px-4 py-3 whitespace-nowrap">Kategori</th>
                <th className="px-4 py-3 whitespace-nowrap text-right">Harga per Jam</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                <th className="px-4 py-3 whitespace-nowrap text-right w-36">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    Tidak ada data lapangan yang sesuai.
                  </td>
                </tr>
              ) : (
                pageRows.map((court, idx) => (
                  <tr
                    key={court.id}
                    className={`${idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'} hover:bg-padel-50/40 transition-colors`}
                  >
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setPreviewCourt(court)}
                        className="block w-20 aspect-[4/3] rounded-md overflow-hidden border border-slate-200 bg-slate-100 hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-padel-700"
                        aria-label={`Lihat gambar ${court.nama}`}
                      >
                        <CourtImage
                          src={court.gambar}
                          alt={`Foto ${court.nama}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {court.nama}
                    </td>
                    <td className="px-4 py-3 text-slate-700 capitalize whitespace-nowrap">
                      {court.kategori}
                    </td>
                    <td className="px-4 py-3 text-slate-900 text-right font-mono tabular-nums whitespace-nowrap">
                      {formatRupiah(court.hargaPerJam)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={
                          court.status === 'aktif'
                            ? 'text-emerald-700 font-medium'
                            : 'text-slate-500 font-medium'
                        }
                      >
                        {court.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() => openEdit(court)}
                        className="text-xs font-semibold text-padel-700 hover:text-padel-900 hover:underline"
                      >
                        Ubah
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onSave({ ...court, status: court.status === 'aktif' ? 'nonaktif' : 'aktif' }, true)
                        }
                        className={`text-xs font-semibold hover:underline ${court.status === 'aktif' ? 'text-rose-600' : 'text-emerald-700'}`}
                      >
                        {court.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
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

      {/* Modal Tambah / Ubah */}
      <Modal
        open={modalOpen}
        title={editingId ? 'Ubah Lapangan' : 'Tambah Lapangan'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="court-nama" className="block text-sm font-medium text-slate-700 mb-1">
              Nama Lapangan
            </label>
            <input
              id="court-nama"
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Court E"
              className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="court-kategori"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Kategori
              </label>
              <select
                id="court-kategori"
                value={kategori}
                onChange={(e) => setKategori(e.target.value as CourtCategory)}
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
              >
                <option value="indoor">Indoor</option>
                <option value="outdoor">Outdoor</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="court-status"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Status
              </label>
              <select
                id="court-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ActiveStatus)}
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
              >
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="court-harga" className="block text-sm font-medium text-slate-700 mb-1">
              Harga per Jam (Rp)
            </label>
            <input
              id="court-harga"
              type="number"
              min="1000"
              step="1000"
              value={hargaPerJam}
              onChange={(e) => setHargaPerJam(e.target.value)}
              className="w-full h-9 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
            />
          </div>

          <div>
            <label htmlFor="court-gambar" className="block text-sm font-medium text-slate-700 mb-1.5">
              Gambar Lapangan
            </label>
            <div className="flex items-start gap-4">
              <div className="w-28 aspect-[4/3] rounded-md overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                <CourtImage
                  src={gambar || undefined}
                  alt="Pratinjau gambar lapangan"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 space-y-2">
                <input
                  id="court-gambar"
                  type="file"
                  accept="image/*"
                  onChange={handleImageFile}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-300 file:text-xs file:font-medium file:bg-white file:text-slate-700 hover:file:bg-slate-50"
                />
                <input
                  type="text"
                  value={gambar}
                  onChange={(e) => setGambar(e.target.value)}
                  placeholder="Atau tempel URL gambar..."
                  aria-label="URL gambar lapangan"
                  className="w-full h-8 px-2.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
                />
                {gambar && (
                  <button
                    type="button"
                    onClick={() => setGambar('')}
                    className="text-xs font-medium text-rose-600 hover:underline"
                  >
                    Hapus gambar
                  </button>
                )}
              </div>
            </div>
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

      {/* Preview Gambar Lapangan */}
      <Modal
        open={Boolean(previewCourt)}
        title={previewCourt ? `${previewCourt.nama}` : ''}
        onClose={() => setPreviewCourt(null)}
        maxWidthClass="max-w-xl"
      >
        {previewCourt && (
          <div className="space-y-3">
            <div className="aspect-[4/3] w-full rounded-md overflow-hidden border border-slate-200 bg-slate-100">
              <CourtImage
                src={previewCourt.gambar}
                alt={`Foto ${previewCourt.nama}`}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex items-center justify-between text-sm text-slate-700">
              <span className="capitalize">
                {previewCourt.kategori} ·{' '}
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatRupiah(previewCourt.hargaPerJam)}/jam
                </span>
              </span>
              <span
                className={
                  previewCourt.status === 'aktif'
                    ? 'text-emerald-700 font-medium'
                    : 'text-slate-500 font-medium'
                }
              >
                {previewCourt.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
