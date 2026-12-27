import { FormEvent, useMemo, useState } from 'react';
import { ActiveStatus, Customer } from '../../types';
import { formatDateID, getTodayISO } from '../../utils/format';
import { Pagination } from '../ui/Pagination';
import { Modal, ToggleStatusButton } from '../ui/Modal';
import { CrudHeader } from './CrudHeader';

interface PelangganPageProps {
  customers: Customer[];
  onSave: (customer: Customer, isEdit: boolean) => void;
  detailId: string | null;
  onCloseDetail: () => void;
}

const PAGE_SIZE = 10;

export function PelangganPage({
  customers,
  onSave,
  detailId,
  onCloseDetail,
}: PelangganPageProps) {
  const detail = customers.find((c) => c.id === detailId);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nama, setNama] = useState('');
  const [telepon, setTelepon] = useState('');
  const [status, setStatus] = useState<ActiveStatus>('aktif');
  const [tanggalDaftar, setTanggalDaftar] = useState(getTodayISO());
  const [formError, setFormError] = useState('');


  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.nama.toLowerCase().includes(q) ||
        c.telepon.toLowerCase().includes(q) ||
        c.status.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
    );
  }, [customers, search]);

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
    setTelepon('');
    setStatus('aktif');
    setTanggalDaftar(getTodayISO());
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (customer: Customer) => {
    setEditingId(customer.id);
    setNama(customer.nama);
    setTelepon(customer.telepon);
    setStatus(customer.status);
    setTanggalDaftar(customer.tanggalDaftar);
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) {
      setFormError('Nama pelanggan wajib diisi.');
      return;
    }
    if (!telepon.trim()) {
      setFormError('Nomor telepon wajib diisi.');
      return;
    }
    if (!tanggalDaftar) {
      setFormError('Tanggal daftar wajib diisi.');
      return;
    }

    const nextId =
      editingId ??
      `PLG-${String(
        customers.reduce((max, c) => Math.max(max, parseInt(c.id.split('-')[1] || '0', 10)), 0) + 1
      ).padStart(3, '0')}`;

    onSave(
      {
        id: nextId,
        nama: nama.trim(),
        telepon: telepon.trim(),
        tanggalDaftar,
        status,
      },
      Boolean(editingId)
    );
    setModalOpen(false);
  };

  return (
    <div>
      <CrudHeader
        title="Kelola Pelanggan"
        searchQuery={search}
        searchPlaceholder="Cari nama, telepon, status..."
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
                <th className="px-4 py-3 whitespace-nowrap">Nama Pelanggan</th>
                <th className="px-4 py-3 whitespace-nowrap">Telepon</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                <th className="px-4 py-3 whitespace-nowrap">Tanggal Daftar</th>
                <th className="px-4 py-3 whitespace-nowrap text-right w-36">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    Tidak ada data pelanggan yang sesuai.
                  </td>
                </tr>
              ) : (
                pageRows.map((customer, idx) => (
                  <tr
                    key={customer.id}
                    className={`${idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'} hover:bg-padel-50/40 transition-colors`}
                  >
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {customer.nama}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {customer.telepon}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={
                          customer.status === 'aktif'
                            ? 'text-emerald-700 font-medium'
                            : 'text-slate-500 font-medium'
                        }
                      >
                        {customer.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatDateID(customer.tanggalDaftar)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() => openEdit(customer)}
                        className="text-xs font-semibold text-padel-700 hover:text-padel-900 hover:underline"
                      >
                        Ubah
                      </button>
                      <ToggleStatusButton
                        active={customer.status === 'aktif'}
                        itemName={customer.nama}
                        onToggle={() =>
                          onSave({ ...customer, status: customer.status === 'aktif' ? 'nonaktif' : 'aktif' }, true)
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

      <Modal open={Boolean(detail)} title="Detail Pelanggan" onClose={onCloseDetail}>
        {detail && (
          <>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm">
              <dt className="text-slate-500">ID</dt>
              <dd className="font-mono text-slate-900">{detail.id}</dd>
              <dt className="text-slate-500">Nama</dt>
              <dd className="font-medium text-slate-900">{detail.nama}</dd>
              <dt className="text-slate-500">Telepon</dt>
              <dd className="font-mono text-slate-900">{detail.telepon}</dd>
              <dt className="text-slate-500">Status</dt>
              <dd className="text-slate-900">{detail.status === 'aktif' ? 'Aktif' : 'Nonaktif'}</dd>
              <dt className="text-slate-500">Tanggal Daftar</dt>
              <dd className="font-mono text-slate-900">{formatDateID(detail.tanggalDaftar)}</dd>
            </dl>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={onCloseDetail}
                className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  onCloseDetail();
                  openEdit(detail);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-padel-700 rounded-md hover:bg-padel-800"
              >
                Ubah
              </button>
            </div>
          </>
        )}
      </Modal>

      <Modal
        open={modalOpen}
        title={editingId ? 'Ubah Pelanggan' : 'Tambah Pelanggan'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="cust-nama" className="block text-sm font-medium text-slate-700 mb-1">
              Nama Pelanggan
            </label>
            <input
              id="cust-nama"
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Raditya Dika"
              className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
            />
          </div>

          <div>
            <label htmlFor="cust-telp" className="block text-sm font-medium text-slate-700 mb-1">
              Telepon
            </label>
            <input
              id="cust-telp"
              type="text"
              value={telepon}
              onChange={(e) => setTelepon(e.target.value)}
              placeholder="0812xxxxxxxx"
              className="w-full h-9 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cust-status" className="block text-sm font-medium text-slate-700 mb-1">
                Status
              </label>
              <select
                id="cust-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ActiveStatus)}
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
              >
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
            </div>

            <div>
              <label htmlFor="cust-tgl" className="block text-sm font-medium text-slate-700 mb-1">
                Tanggal Daftar
              </label>
              <input
                id="cust-tgl"
                type="date"
                value={tanggalDaftar}
                onChange={(e) => setTanggalDaftar(e.target.value)}
                className="w-full h-9 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
              />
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
    </div>
  );
}
