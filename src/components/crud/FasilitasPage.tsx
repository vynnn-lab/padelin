import { FormEvent, useMemo, useState } from 'react';
import { ActiveStatus, Facility } from '../../types';
import { formatRupiah } from '../../utils/format';
import { Pagination } from '../ui/Pagination';
import { Modal, ToggleStatusButton } from '../ui/Modal';
import { CrudHeader } from './CrudHeader';

interface FasilitasPageProps {
  facilities: Facility[];
  onSave: (facility: Facility, isEdit: boolean) => void;
}

const PAGE_SIZE = 10;

export function FasilitasPage({
  facilities,
  onSave,
}: FasilitasPageProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nama, setNama] = useState('');
  const [harga, setHarga] = useState('25000');
  const [satuan, setSatuan] = useState('unit');
  const [status, setStatus] = useState<ActiveStatus>('aktif');
  const [stok, setStok] = useState('0');
  const [jenis, setJenis] = useState<Facility['jenis']>('sewa');
  const [formError, setFormError] = useState('');


  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return facilities;
    return facilities.filter(
      (f) =>
        f.nama.toLowerCase().includes(q) ||
        f.satuan.toLowerCase().includes(q) ||
        f.status.toLowerCase().includes(q) ||
        f.id.toLowerCase().includes(q)
    );
  }, [facilities, search]);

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
    setHarga('25000');
    setSatuan('unit');
    setJenis('sewa');
    setStok('0');
    setStatus('aktif');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (facility: Facility) => {
    setEditingId(facility.id);
    setNama(facility.nama);
    setHarga(String(facility.harga));
    setSatuan(facility.satuan);
    setJenis(facility.jenis);
    setStok(String(facility.stok));
    setStatus(facility.status);
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericHarga = Number(harga);
    if (!nama.trim()) {
      setFormError('Nama fasilitas & FnB wajib diisi.');
      return;
    }
    if (!Number.isFinite(numericHarga) || numericHarga <= 0) {
      setFormError('Harga harus lebih dari 0.');
      return;
    }
    if (!satuan.trim()) {
      setFormError('Satuan wajib diisi.');
      return;
    }

    if (!stok.trim() || !Number.isInteger(Number(stok)) || Number(stok) < 0) {
      setFormError('Stok harus bilangan bulat 0 atau lebih.');
      return;
    }

    const nextId =
      editingId ??
      `FAS-${String(
        facilities.reduce((max, f) => Math.max(max, parseInt(f.id.split('-')[1] || '0', 10)), 0) + 1
      ).padStart(2, '0')}`;

    onSave(
      {
        id: nextId,
        nama: nama.trim(),
        harga: Math.round(numericHarga),
        satuan: satuan.trim(),
        stok: Number(stok),
        jenis,
        status,
      },
      Boolean(editingId)
    );
    setModalOpen(false);
  };

  return (
    <div>
      <CrudHeader
        title="Kelola Fasilitas & FnB"
        searchQuery={search}
        searchPlaceholder="Cari fasilitas & FnB..."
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
                <th className="px-4 py-3 whitespace-nowrap">Nama Fasilitas &amp; FnB</th>
                <th className="px-4 py-3 whitespace-nowrap text-right">Harga</th>
                <th className="px-4 py-3 whitespace-nowrap">Satuan</th>
                <th className="px-4 py-3 whitespace-nowrap">Jenis</th>
                <th className="px-4 py-3 whitespace-nowrap text-right">Stok</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                <th className="px-4 py-3 whitespace-nowrap text-right w-36">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    Tidak ada data fasilitas &amp; FnB yang sesuai.
                  </td>
                </tr>
              ) : (
                pageRows.map((facility, idx) => (
                  <tr
                    key={facility.id}
                    className={`${idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'} hover:bg-padel-50/40 transition-colors`}
                  >
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {facility.nama}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {formatRupiah(facility.harga)}
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      {facility.satuan}
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      {facility.jenis === 'fnb' ? 'FnB' : 'Sewa'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {facility.stok}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={
                          facility.status === 'aktif'
                            ? 'text-emerald-700 font-medium'
                            : 'text-slate-500 font-medium'
                        }
                      >
                        {facility.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() => openEdit(facility)}
                        className="text-xs font-semibold text-padel-700 hover:text-padel-900 hover:underline"
                      >
                        Ubah
                      </button>
                      <ToggleStatusButton
                        active={facility.status === 'aktif'}
                        itemName={facility.nama}
                        onToggle={() =>
                          onSave({ ...facility, status: facility.status === 'aktif' ? 'nonaktif' : 'aktif' }, true)
                        }
                      />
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
        title={editingId ? 'Ubah Fasilitas & FnB' : 'Tambah Fasilitas & FnB'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fac-nama" className="block text-sm font-medium text-slate-700 mb-1">
              Nama Fasilitas &amp; FnB
            </label>
            <input
              id="fac-nama"
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Grip Raket"
              className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="fac-harga" className="block text-sm font-medium text-slate-700 mb-1">
                Harga (Rp)
              </label>
              <input
                id="fac-harga"
                type="number"
                min="1000"
                step="500"
                value={harga}
                onChange={(e) => setHarga(e.target.value)}
                className="w-full h-9 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
              />
            </div>

            <div>
              <label htmlFor="fac-satuan" className="block text-sm font-medium text-slate-700 mb-1">
                Satuan
              </label>
              <input
                id="fac-satuan"
                type="text"
                value={satuan}
                onChange={(e) => setSatuan(e.target.value)}
                placeholder="unit / pcs / botol"
                className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
              />
            </div>
          </div>

          <div>
            <label htmlFor="fac-jenis" className="block text-sm font-medium text-slate-700 mb-1">
              Jenis
            </label>
            <select
              id="fac-jenis"
              value={jenis}
              onChange={(e) => setJenis(e.target.value as Facility['jenis'])}
              className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
            >
              <option value="sewa">Sewa (barang kembali)</option>
              <option value="fnb">FnB (habis pakai, stok berkurang)</option>
            </select>
          </div>

          <div>
            <label htmlFor="fac-stok" className="block text-sm font-medium text-slate-700 mb-1">
              Stok
            </label>
            <input
              id="fac-stok"
              type="number"
              min="0"
              step="1"
              value={stok}
              onChange={(e) => setStok(e.target.value)}
              className="w-full h-9 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
            />
          </div>

          <div>
            <label htmlFor="fac-status" className="block text-sm font-medium text-slate-700 mb-1">
              Status
            </label>
            <select
              id="fac-status"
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
